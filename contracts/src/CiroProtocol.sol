// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ERC721} from "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";

/// @title CiroProtocol
/// @notice Türk usulü cirolu senet. Her senet bir ERC-721 token'dır.
///         - Borçlu senet düzenler, senet lehtara mint edilir.
///         - Sahip senedi ciro edebilir; ciro eden teminat kilitler ve ciro zincirine girer.
///         - Senedi yalnızca onaylı finansörler satın alabilir.
///         - Vadede borçlu öder, teminatlar iade edilir.
///         - Ödenmezse zincirin sonundan başına doğru teminatlardan tahsilat yapılır.
contract CiroProtocol is ERC721, Ownable, ReentrancyGuard {
    using SafeERC20 for IERC20;

    // ------------------------------------------------------------------
    // Tipler
    // ------------------------------------------------------------------

    enum Status {
        Active,
        Listed,
        Financed,
        Paid,
        Defaulted
    }

    struct Note {
        uint256 id;
        address debtor;
        address payee;
        uint256 amount;
        uint64 maturity;
        uint256 askPrice;
        Status status;
        uint64 issuedAt;
    }

    // ------------------------------------------------------------------
    // Sabitler ve parametreler
    // ------------------------------------------------------------------

    uint256 public constant BPS = 10_000;
    uint256 public constant MAX_ENDORSERS = 5;

    IERC20 public immutable usdc;

    uint256 public issueFee = 1e6; // 1 mUSDC (6 decimal)
    uint256 public financingFeeBps = 100; // %1
    uint256 public endorseCollateralBps = 2_000; // %20

    /// @notice Birikmiş protokol ücretleri.
    uint256 public treasury;

    /// @notice Bir sonraki senedin id'si. Senet id'leri 0'dan başlar: 0 .. nextId-1.
    uint256 public nextId;

    // ------------------------------------------------------------------
    // Depolama
    // ------------------------------------------------------------------

    mapping(uint256 => Note) private _notes;
    mapping(uint256 => address[]) private _endorsers;
    mapping(uint256 => uint256[]) private _collaterals; // _endorsers ile aynı sırada
    mapping(uint256 => bool) private _wasFinanced;
    mapping(address => bool) private _financiers;
    mapping(address => uint256) private _paidCount;
    mapping(address => uint256) private _defaultCount;

    /// @dev Yalnızca endorse / buyNote sırasında true olur; standart transferleri kapatmak için.
    bool private _protocolTransfer;

    // ------------------------------------------------------------------
    // Eventler
    // ------------------------------------------------------------------

    event NoteIssued(uint256 indexed id, address indexed debtor, address indexed payee, uint256 amount, uint64 maturity);
    event NoteEndorsed(uint256 indexed id, address indexed from, address indexed to, uint256 collateral);
    event NoteListed(uint256 indexed id, uint256 askPrice);
    event NoteListingCancelled(uint256 indexed id);
    event NoteFinanced(uint256 indexed id, address indexed seller, address indexed financier, uint256 price, uint256 fee);
    event NoteRepaid(uint256 indexed id, address indexed payer, address indexed holder, uint256 amount);
    event CollateralSeized(uint256 indexed id, address indexed endorser, uint256 amount);
    event CollateralReturned(uint256 indexed id, address indexed endorser, uint256 amount);
    event NoteDefaulted(uint256 indexed id, uint256 recovered, uint256 shortfall);
    event FinancierAdded(address indexed addr);
    event FinancierRemoved(address indexed addr);
    event TreasuryWithdrawn(address indexed to, uint256 amount);
    event EndorseCollateralBpsUpdated(uint256 bps);

    // ------------------------------------------------------------------
    // Hatalar
    // ------------------------------------------------------------------

    error NoteNotFound();
    error NotHolder();
    error NotFinancier();
    error InvalidAddress();
    error InvalidAmount();
    error InvalidMaturity();
    error InvalidStatus();
    error Matured();
    error NotMatured();
    error ChainFull();
    error PriceTooLow();
    error TransfersDisabled();

    // ------------------------------------------------------------------
    // Kurulum
    // ------------------------------------------------------------------

    constructor(IERC20 usdc_) ERC721("Ciro Senet", "SENET") Ownable(msg.sender) {
        if (address(usdc_) == address(0)) revert InvalidAddress();
        usdc = usdc_;
    }

    // ------------------------------------------------------------------
    // Finansör yönetimi
    // ------------------------------------------------------------------

    function addFinancier(address addr) external onlyOwner {
        if (addr == address(0)) revert InvalidAddress();
        _financiers[addr] = true;
        emit FinancierAdded(addr);
    }

    function removeFinancier(address addr) external onlyOwner {
        _financiers[addr] = false;
        emit FinancierRemoved(addr);
    }

    /// @notice Ciro teminat oranını değiştirir (yalnızca yeni cirolar için geçerli). En fazla %100.
    function setEndorseCollateralBps(uint256 bps) external onlyOwner {
        if (bps > BPS) revert InvalidAmount();
        endorseCollateralBps = bps;
        emit EndorseCollateralBpsUpdated(bps);
    }

    function isFinancier(address addr) external view returns (bool) {
        return _financiers[addr];
    }

    // ------------------------------------------------------------------
    // Senet yaşam döngüsü
    // ------------------------------------------------------------------

    /// @notice Borçlu (msg.sender) senet düzenler. issueFee tahsil edilir.
    function issueNote(address payee, uint256 amount, uint64 maturity) external nonReentrant returns (uint256 id) {
        if (payee == address(0) || payee == msg.sender) revert InvalidAddress();
        if (amount == 0) revert InvalidAmount();
        if (maturity <= block.timestamp) revert InvalidMaturity();

        id = nextId++;
        _notes[id] = Note({
            id: id,
            debtor: msg.sender,
            payee: payee,
            amount: amount,
            maturity: maturity,
            askPrice: 0,
            status: Status.Active,
            issuedAt: uint64(block.timestamp)
        });

        uint256 fee = issueFee;
        if (fee > 0) {
            treasury += fee;
            usdc.safeTransferFrom(msg.sender, address(this), fee);
        }

        _mint(payee, id); // _safeMint değil: alıcı kontrata geri çağrı (reentrancy yüzeyi) açmıyoruz
        emit NoteIssued(id, msg.sender, payee, amount, maturity);
    }

    /// @notice Sahip senedi `to` adresine ciro eder ve teminat kilitler.
    function endorse(uint256 id, address to) external nonReentrant {
        Note storage n = _existing(id);
        if (ownerOf(id) != msg.sender) revert NotHolder();
        if (n.status != Status.Active && n.status != Status.Financed) revert InvalidStatus();
        if (block.timestamp >= n.maturity) revert Matured();
        if (to == address(0) || to == msg.sender) revert InvalidAddress();
        if (_endorsers[id].length >= MAX_ENDORSERS) revert ChainFull();

        uint256 collateral = _collateralFor(n.amount);
        _endorsers[id].push(msg.sender);
        _collaterals[id].push(collateral);

        if (collateral > 0) usdc.safeTransferFrom(msg.sender, address(this), collateral);
        _moveNote(msg.sender, to, id);

        emit NoteEndorsed(id, msg.sender, to, collateral);
    }

    /// @notice Sahip senedi finansörlere satışa çıkarır.
    function listForFinancing(uint256 id, uint256 askPrice) external {
        Note storage n = _existing(id);
        if (ownerOf(id) != msg.sender) revert NotHolder();
        if (n.status != Status.Active && n.status != Status.Financed) revert InvalidStatus();
        if (block.timestamp >= n.maturity) revert Matured();
        if (askPrice == 0) revert InvalidAmount();
        if (askPrice < _collateralFor(n.amount) + _feeFor(askPrice)) revert PriceTooLow();
        if (_endorsers[id].length >= MAX_ENDORSERS) revert ChainFull();

        n.askPrice = askPrice;
        n.status = Status.Listed;
        emit NoteListed(id, askPrice);
    }

    /// @notice Sahip satış ilanını geri çeker.
    function cancelListing(uint256 id) external {
        Note storage n = _existing(id);
        if (ownerOf(id) != msg.sender) revert NotHolder();
        if (n.status != Status.Listed) revert InvalidStatus();

        n.askPrice = 0;
        n.status = _wasFinanced[id] ? Status.Financed : Status.Active;
        emit NoteListingCancelled(id);
    }

    /// @notice Onaylı finansör ilandaki senedi satın alır.
    ///         Satıcıya giden = fiyat - satıcının teminatı - finansman ücreti.
    function buyNote(uint256 id) external nonReentrant {
        if (!_financiers[msg.sender]) revert NotFinancier();
        Note storage n = _existing(id);
        if (n.status != Status.Listed) revert InvalidStatus();
        if (block.timestamp >= n.maturity) revert Matured();

        address seller = ownerOf(id);
        if (seller == msg.sender) revert InvalidAddress();
        if (_endorsers[id].length >= MAX_ENDORSERS) revert ChainFull();

        uint256 price = n.askPrice;
        uint256 fee = _feeFor(price);
        uint256 collateral = _collateralFor(n.amount);
        if (price < fee + collateral) revert PriceTooLow();
        uint256 payout = price - fee - collateral;

        // Durum güncellemeleri (dış çağrılardan önce)
        n.askPrice = 0;
        n.status = Status.Financed;
        _wasFinanced[id] = true;
        treasury += fee;
        _endorsers[id].push(seller);
        _collaterals[id].push(collateral);
        _moveNote(seller, msg.sender, id);

        // Para hareketleri
        usdc.safeTransferFrom(msg.sender, address(this), price);
        if (payout > 0) usdc.safeTransfer(seller, payout);

        emit NoteEndorsed(id, seller, msg.sender, collateral);
        emit NoteFinanced(id, seller, msg.sender, price, fee);
    }

    /// @notice Senet tutarını öder. Para senedin o anki sahibine gider, tüm teminatlar iade edilir.
    function repay(uint256 id) external nonReentrant {
        Note storage n = _existing(id);
        if (n.status != Status.Active && n.status != Status.Listed && n.status != Status.Financed) {
            revert InvalidStatus();
        }

        address holder = ownerOf(id);
        uint256 amount = n.amount;

        n.status = Status.Paid;
        n.askPrice = 0;
        _paidCount[n.debtor] += 1;

        usdc.safeTransferFrom(msg.sender, holder, amount);
        _returnAllCollateral(id);

        emit NoteRepaid(id, msg.sender, holder, amount);
    }

    /// @notice Vadesi geçmiş, ödenmemiş senette sahip teminatlardan tahsilat yapar.
    ///         Ciro zincirinde sondan başa doğru gidilir; kullanılmayan teminat iade edilir.
    function claimDefault(uint256 id) external nonReentrant {
        Note storage n = _existing(id);
        address holder = ownerOf(id);
        if (holder != msg.sender) revert NotHolder();
        if (n.status != Status.Active && n.status != Status.Listed && n.status != Status.Financed) {
            revert InvalidStatus();
        }
        if (block.timestamp <= n.maturity) revert NotMatured();

        n.status = Status.Defaulted;
        n.askPrice = 0;
        _defaultCount[n.debtor] += 1;

        address[] storage ends = _endorsers[id];
        uint256[] storage cols = _collaterals[id];
        uint256 remaining = n.amount;

        for (uint256 i = ends.length; i > 0;) {
            unchecked {
                --i;
            }
            uint256 c = cols[i];
            if (c == 0) continue;
            cols[i] = 0;

            uint256 take = c < remaining ? c : remaining;
            remaining -= take;
            uint256 refund = c - take;

            if (take > 0) emit CollateralSeized(id, ends[i], take);
            if (refund > 0) {
                usdc.safeTransfer(ends[i], refund);
                emit CollateralReturned(id, ends[i], refund);
            }
        }

        uint256 recovered = n.amount - remaining;
        if (recovered > 0) usdc.safeTransfer(holder, recovered);

        emit NoteDefaulted(id, recovered, remaining);
    }

    // ------------------------------------------------------------------
    // Hazine
    // ------------------------------------------------------------------

    function withdrawTreasury(address to) external onlyOwner nonReentrant {
        if (to == address(0)) revert InvalidAddress();
        uint256 amount = treasury;
        treasury = 0;
        usdc.safeTransfer(to, amount);
        emit TreasuryWithdrawn(to, amount);
    }

    // ------------------------------------------------------------------
    // Okuma fonksiyonları
    // ------------------------------------------------------------------

    function getNote(uint256 id) external view returns (Note memory) {
        if (id >= nextId) revert NoteNotFound();
        return _notes[id];
    }

    function getEndorsers(uint256 id) external view returns (address[] memory) {
        return _endorsers[id];
    }

    /// @notice Ciro zincirindeki her kişinin şu an kilitli teminatı (getEndorsers ile aynı sırada).
    function getCollaterals(uint256 id) external view returns (uint256[] memory) {
        return _collaterals[id];
    }

    function creditOf(address account) external view returns (uint256 paidCount, uint256 defaultCount) {
        return (_paidCount[account], _defaultCount[account]);
    }

    // ------------------------------------------------------------------
    // İç yardımcılar
    // ------------------------------------------------------------------

    function _existing(uint256 id) private view returns (Note storage) {
        if (id >= nextId) revert NoteNotFound();
        return _notes[id];
    }

    function _collateralFor(uint256 amount) private view returns (uint256) {
        return (amount * endorseCollateralBps) / BPS;
    }

    function _feeFor(uint256 price) private view returns (uint256) {
        return (price * financingFeeBps) / BPS;
    }

    function _returnAllCollateral(uint256 id) private {
        address[] storage ends = _endorsers[id];
        uint256[] storage cols = _collaterals[id];
        for (uint256 i = 0; i < ends.length; i++) {
            uint256 c = cols[i];
            if (c == 0) continue;
            cols[i] = 0;
            usdc.safeTransfer(ends[i], c);
            emit CollateralReturned(id, ends[i], c);
        }
    }

    function _moveNote(address from, address to, uint256 id) private {
        _protocolTransfer = true;
        _transfer(from, to, id);
        _protocolTransfer = false;
    }

    /// @dev Standart ERC-721 transferlerini kapatır. Yalnızca mint ve protokol içi transfer serbest.
    function _update(address to, uint256 tokenId, address auth) internal override returns (address) {
        address from = _ownerOf(tokenId);
        if (from != address(0) && !_protocolTransfer) revert TransfersDisabled();
        return super._update(to, tokenId, auth);
    }
}
