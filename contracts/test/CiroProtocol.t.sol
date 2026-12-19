// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {CiroProtocol} from "../src/CiroProtocol.sol";
import {MockUSDC} from "../src/MockUSDC.sol";

/// Testlerin ortak kurulumu: sahte USDC, protokol ve oyuncular.
///   debtor = borçlu (senedi düzenleyen)
///   alice  = lehtar (senedin ilk sahibi)
///   bob, carol = ciro zincirindeki diğer kişiler
///   fin    = admin tarafından onaylanmış finansör (banka/faktoring)
///   eve    = finansör OLMAYAN sıradan kullanıcı
contract CiroTestBase is Test {
    MockUSDC usdc;
    CiroProtocol ciro;

    address admin = makeAddr("admin");
    address debtor = makeAddr("debtor");
    address alice = makeAddr("alice");
    address bob = makeAddr("bob");
    address carol = makeAddr("carol");
    address dave = makeAddr("dave");
    address frank = makeAddr("frank");
    address fin = makeAddr("fin");
    address eve = makeAddr("eve");

    uint256 constant AMOUNT = 1_000e6; // 1.000 mUSDC
    uint256 constant COLLATERAL = 200e6; // %20 teminat
    uint256 constant ISSUE_FEE = 1e6; // 1 mUSDC

    function setUp() public virtual {
        usdc = new MockUSDC();
        vm.prank(admin);
        ciro = new CiroProtocol(IERC20(address(usdc)));
        vm.prank(admin);
        ciro.addFinancier(fin);

        address[9] memory people = [debtor, alice, bob, carol, dave, frank, fin, eve, admin];
        for (uint256 i = 0; i < people.length; i++) {
            vm.startPrank(people[i]);
            usdc.faucet(); // herkese 10.000 mUSDC
            usdc.approve(address(ciro), type(uint256).max);
            vm.stopPrank();
        }
    }

    function _issue() internal returns (uint256 id) {
        vm.prank(debtor);
        id = ciro.issueNote(alice, AMOUNT, uint64(block.timestamp + 2 minutes));
    }
}

contract CiroProtocolTest is CiroTestBase {
    // ------------------------------------------------------------------
    // 1) SENET DÜZENLEME
    // ------------------------------------------------------------------

    /// Borçlu senet düzenleyince: senet lehtara (alice) NFT olarak gelir,
    /// bilgiler doğru kaydedilir ve 1 mUSDC düzenleme ücreti hazineye gider.
    function test_IssueNote_MintsToPayeeAndChargesFee() public {
        uint256 debtorBefore = usdc.balanceOf(debtor);
        uint256 id = _issue();

        assertEq(id, 0, "ilk senet id'si 0 olmali");
        assertEq(ciro.nextId(), 1);
        assertEq(ciro.ownerOf(id), alice, "senet lehtara mint edilmeli");

        CiroProtocol.Note memory n = ciro.getNote(id);
        assertEq(n.debtor, debtor);
        assertEq(n.payee, alice);
        assertEq(n.amount, AMOUNT);
        assertEq(uint8(n.status), uint8(CiroProtocol.Status.Active));
        assertEq(n.issuedAt, block.timestamp);

        assertEq(usdc.balanceOf(debtor), debtorBefore - ISSUE_FEE, "borclu 1 mUSDC ucret odemeli");
        assertEq(ciro.treasury(), ISSUE_FEE, "ucret hazineye gitmeli");
    }

    /// Vadesi geçmişte ya da şu an olan senet düzenlenemez.
    function test_IssueNote_RevertsIfMaturityNotInFuture() public {
        vm.prank(debtor);
        vm.expectRevert(CiroProtocol.InvalidMaturity.selector);
        ciro.issueNote(alice, AMOUNT, uint64(block.timestamp));
    }

    /// Tutar sıfır olamaz, borçlu kendine senet yazamaz.
    function test_IssueNote_RevertsOnBadInput() public {
        vm.startPrank(debtor);
        vm.expectRevert(CiroProtocol.InvalidAmount.selector);
        ciro.issueNote(alice, 0, uint64(block.timestamp + 60));
        vm.expectRevert(CiroProtocol.InvalidAddress.selector);
        ciro.issueNote(debtor, AMOUNT, uint64(block.timestamp + 60));
        vm.stopPrank();
    }

    // ------------------------------------------------------------------
    // 2) CİRO + TEMİNAT KİLİTLEME
    // ------------------------------------------------------------------

    /// Alice senedi Bob'a ciro edince: Alice'ten %20 (200 mUSDC) teminat kontrata kilitlenir,
    /// Alice ciro zincirine girer ve senet Bob'a geçer.
    function test_Endorse_LocksCollateralAndAddsToChain() public {
        uint256 id = _issue();
        uint256 aliceBefore = usdc.balanceOf(alice);

        vm.prank(alice);
        ciro.endorse(id, bob);

        assertEq(ciro.ownerOf(id), bob, "senet Bob'a gecmeli");
        assertEq(usdc.balanceOf(alice), aliceBefore - COLLATERAL, "Alice 200 teminat kilitlemeli");
        address[] memory chain = ciro.getEndorsers(id);
        assertEq(chain.length, 1);
        assertEq(chain[0], alice);
        assertEq(ciro.getCollaterals(id)[0], COLLATERAL);
    }

    /// Senedin sahibi olmayan biri ciro edemez.
    function test_Endorse_RevertsIfNotHolder() public {
        uint256 id = _issue();
        vm.prank(bob);
        vm.expectRevert(CiroProtocol.NotHolder.selector);
        ciro.endorse(id, carol);
    }

    /// Ciro zinciri en fazla 5 kişi olabilir; 6. ciro reddedilir.
    function test_Endorse_ChainLimitedToFive() public {
        uint256 id = _issue();
        address[6] memory hops = [alice, bob, carol, dave, frank, eve];
        for (uint256 i = 0; i < 5; i++) {
            vm.prank(hops[i]);
            ciro.endorse(id, hops[i + 1]);
        }
        assertEq(ciro.getEndorsers(id).length, 5);

        vm.prank(eve);
        vm.expectRevert(CiroProtocol.ChainFull.selector);
        ciro.endorse(id, alice);
    }

    // ------------------------------------------------------------------
    // 3) FİNANSÖR OLMAYAN SENET ALAMAZ
    // ------------------------------------------------------------------

    /// Hukuki kural: bireyler senet kıramaz. Onaysız (eve) buyNote çağıramaz.
    function test_BuyNote_RevertsForNonFinancier() public {
        uint256 id = _issue();
        vm.prank(alice);
        ciro.listForFinancing(id, 950e6);

        vm.prank(eve);
        vm.expectRevert(CiroProtocol.NotFinancier.selector);
        ciro.buyNote(id);
    }

    /// Admin finansörlüğü geri alınca o adres de artık alamaz.
    function test_BuyNote_RevertsAfterFinancierRemoved() public {
        uint256 id = _issue();
        vm.prank(alice);
        ciro.listForFinancing(id, 950e6);
        vm.prank(admin);
        ciro.removeFinancier(fin);

        vm.prank(fin);
        vm.expectRevert(CiroProtocol.NotFinancier.selector);
        ciro.buyNote(id);
    }

    /// Finansör ekleme/çıkarma yalnızca admin (owner) yetkisidir.
    function test_AddFinancier_OnlyOwner() public {
        vm.prank(eve);
        vm.expectRevert(abi.encodeWithSelector(Ownable.OwnableUnauthorizedAccount.selector, eve));
        ciro.addFinancier(eve);
        assertFalse(ciro.isFinancier(eve));
        assertTrue(ciro.isFinancier(fin));
    }

    // ------------------------------------------------------------------
    // 4) ALIŞ VE ÜCRET HESABI
    // ------------------------------------------------------------------

    /// Alice→Bob ciro, Bob 950'ye listeler, finansör alır.
    /// Hesap: ücret = 950 x %1 = 9,5 ; Bob'un teminatı = 200 ; Bob'a giden = 950 - 9,5 - 200 = 740,5.
    /// Hazine = 1 (düzenleme) + 9,5 = 10,5 mUSDC. Bob zincire eklenir, senet finansöre geçer.
    function test_BuyNote_PaysSellerMinusFeeAndCollateral() public {
        uint256 id = _issue();
        vm.prank(alice);
        ciro.endorse(id, bob);
        vm.prank(bob);
        ciro.listForFinancing(id, 950e6);

        uint256 bobBefore = usdc.balanceOf(bob);
        uint256 finBefore = usdc.balanceOf(fin);

        vm.prank(fin);
        ciro.buyNote(id);

        assertEq(ciro.ownerOf(id), fin, "senet finansore gecmeli");
        assertEq(usdc.balanceOf(fin), finBefore - 950e6, "finansor 950 odemeli");
        assertEq(usdc.balanceOf(bob), bobBefore + 740_500_000, "Bob 740,5 almali");
        assertEq(ciro.treasury(), ISSUE_FEE + 9_500_000, "hazine 10,5 olmali");

        CiroProtocol.Note memory n = ciro.getNote(id);
        assertEq(uint8(n.status), uint8(CiroProtocol.Status.Financed));
        assertEq(n.askPrice, 0);

        address[] memory chain = ciro.getEndorsers(id);
        assertEq(chain.length, 2);
        assertEq(chain[0], alice);
        assertEq(chain[1], bob, "satici zincirin sonuna eklenmeli");
        // Kontratta kilitli: Alice 200 + Bob 200 teminat + 10,5 hazine
        assertEq(usdc.balanceOf(address(ciro)), 400e6 + ISSUE_FEE + 9_500_000);
    }

    /// Listelenmemiş senet alınamaz; ilan iptal edilince de alınamaz.
    function test_BuyNote_RequiresListing() public {
        uint256 id = _issue();
        vm.prank(fin);
        vm.expectRevert(CiroProtocol.InvalidStatus.selector);
        ciro.buyNote(id);

        vm.startPrank(alice);
        ciro.listForFinancing(id, 950e6);
        ciro.cancelListing(id);
        vm.stopPrank();
        assertEq(uint8(ciro.getNote(id).status), uint8(CiroProtocol.Status.Active));

        vm.prank(fin);
        vm.expectRevert(CiroProtocol.InvalidStatus.selector);
        ciro.buyNote(id);
    }

    /// Talep fiyatı teminat + ücreti karşılamıyorsa listeleme reddedilir.
    function test_List_RevertsIfPriceBelowCollateralPlusFee() public {
        uint256 id = _issue();
        vm.prank(alice);
        vm.expectRevert(CiroProtocol.PriceTooLow.selector);
        ciro.listForFinancing(id, 200e6);
    }

    /// Admin biriken ücretleri hazineden çekebilir; başkası çekemez.
    function test_WithdrawTreasury() public {
        _issue();
        vm.prank(eve);
        vm.expectRevert(abi.encodeWithSelector(Ownable.OwnableUnauthorizedAccount.selector, eve));
        ciro.withdrawTreasury(eve);

        uint256 before = usdc.balanceOf(admin);
        vm.prank(admin);
        ciro.withdrawTreasury(admin);
        assertEq(usdc.balanceOf(admin), before + ISSUE_FEE);
        assertEq(ciro.treasury(), 0);
    }

    // ------------------------------------------------------------------
    // 5) ÖDEMEDE TEMİNAT İADESİ
    // ------------------------------------------------------------------

    /// Alice→Bob ciro, Bob finansöre satar, borçlu öder:
    /// 1.000 mUSDC finansöre gider, Alice ve Bob'un 200'er teminatı iade edilir,
    /// borçlunun "ödedi" sayacı 1 artar.
    function test_Repay_PaysHolderAndReturnsAllCollateral() public {
        uint256 id = _issue();
        vm.prank(alice);
        ciro.endorse(id, bob);
        vm.prank(bob);
        ciro.listForFinancing(id, 950e6);
        vm.prank(fin);
        ciro.buyNote(id);

        uint256 aliceBefore = usdc.balanceOf(alice);
        uint256 bobBefore = usdc.balanceOf(bob);
        uint256 finBefore = usdc.balanceOf(fin);

        vm.prank(debtor);
        ciro.repay(id);

        assertEq(usdc.balanceOf(fin), finBefore + AMOUNT, "finansor 1000 almali");
        assertEq(usdc.balanceOf(alice), aliceBefore + COLLATERAL, "Alice teminati iade");
        assertEq(usdc.balanceOf(bob), bobBefore + COLLATERAL, "Bob teminati iade");
        assertEq(uint8(ciro.getNote(id).status), uint8(CiroProtocol.Status.Paid));
        // Kontratta yalnızca hazine kalmalı
        assertEq(usdc.balanceOf(address(ciro)), ciro.treasury());

        (uint256 paid, uint256 defaulted) = ciro.creditOf(debtor);
        assertEq(paid, 1);
        assertEq(defaulted, 0);
    }

    /// Ödenmiş senet ikinci kez ödenemez ve temerrüde düşürülemez.
    function test_Repay_CannotRepayOrDefaultTwice() public {
        uint256 id = _issue();
        vm.prank(debtor);
        ciro.repay(id);

        vm.prank(debtor);
        vm.expectRevert(CiroProtocol.InvalidStatus.selector);
        ciro.repay(id);

        vm.warp(block.timestamp + 3 minutes);
        vm.prank(alice);
        vm.expectRevert(CiroProtocol.InvalidStatus.selector);
        ciro.claimDefault(id);
    }

    // ------------------------------------------------------------------
    // 6) ÖDENMEYEN SENETTE SONDAN BAŞA TAHSİLAT
    // ------------------------------------------------------------------

    /// Teminat oranı %50 yapılır. Zincir: Alice → Bob → Carol, Carol finansöre satar.
    /// Kilitli teminatlar: Alice 500, Bob 500, Carol 500 (toplam 1.500 > 1.000 borç).
    /// Vade geçer, borçlu ödemez. Tahsilat sondan başa: önce Carol (500), sonra Bob (500).
    /// Borç kapandığı için Alice'in teminatı (500) kullanılmaz ve geri iade edilir.
    function test_ClaimDefault_SeizesFromLastToFirstAndRefundsUnused() public {
        vm.prank(admin);
        ciro.setEndorseCollateralBps(5_000);

        uint256 id = _issue();
        vm.prank(alice);
        ciro.endorse(id, bob);
        vm.prank(bob);
        ciro.endorse(id, carol);
        vm.prank(carol);
        ciro.listForFinancing(id, 980e6);
        vm.prank(fin);
        ciro.buyNote(id);

        uint256 aliceBefore = usdc.balanceOf(alice);
        uint256 bobBefore = usdc.balanceOf(bob);
        uint256 carolBefore = usdc.balanceOf(carol);
        uint256 finBefore = usdc.balanceOf(fin);

        vm.warp(block.timestamp + 3 minutes);

        // Beklenen olaylar: önce Carol'dan, sonra Bob'dan tahsilat
        vm.expectEmit(true, true, false, true, address(ciro));
        emit CiroProtocol.CollateralSeized(id, carol, 500e6);
        vm.expectEmit(true, true, false, true, address(ciro));
        emit CiroProtocol.CollateralSeized(id, bob, 500e6);
        vm.expectEmit(true, false, false, true, address(ciro));
        emit CiroProtocol.NoteDefaulted(id, AMOUNT, 0);

        vm.prank(fin);
        ciro.claimDefault(id);

        assertEq(usdc.balanceOf(fin), finBefore + AMOUNT, "finansor tam 1000 tahsil etmeli");
        assertEq(usdc.balanceOf(carol), carolBefore, "Carol teminatini kaybetti");
        assertEq(usdc.balanceOf(bob), bobBefore, "Bob teminatini kaybetti");
        assertEq(usdc.balanceOf(alice), aliceBefore + 500e6, "Alice teminati iade edilmeli");
        assertEq(uint8(ciro.getNote(id).status), uint8(CiroProtocol.Status.Defaulted));

        (uint256 paid, uint256 defaulted) = ciro.creditOf(debtor);
        assertEq(paid, 0);
        assertEq(defaulted, 1, "borclunun temerrut sayaci artmali");
    }

    /// Teminat oranı %40. Zincir: Alice → Bob → Carol → Dave (her biri 400 kilitler, toplam 1.200).
    /// Vade geçer: sondan başa Carol 400 + Bob 400 tam kesilir, Alice'ten yalnızca kalan 200 kesilir.
    /// Alice'in kullanılmayan 200'ü iade edilir. (Bir teminatın KISMEN kesildiğini doğrular.)
    function test_ClaimDefault_PartiallyUsesOneCollateral() public {
        vm.prank(admin);
        ciro.setEndorseCollateralBps(4_000); // %40

        vm.prank(debtor);
        uint256 id = ciro.issueNote(alice, AMOUNT, uint64(block.timestamp + 2 minutes));
        // Zincir: Alice (400) → Bob (400) → Carol (400). Toplam 1.200, borç 1.000.
        vm.prank(alice);
        ciro.endorse(id, bob);
        vm.prank(bob);
        ciro.endorse(id, carol);
        vm.prank(carol);
        ciro.endorse(id, dave);

        uint256 aliceBefore = usdc.balanceOf(alice);
        uint256 daveBefore = usdc.balanceOf(dave);
        vm.warp(block.timestamp + 3 minutes);
        vm.prank(dave);
        ciro.claimDefault(id);

        // Carol 400 + Bob 400 + Alice'ten 200 = 1.000. Alice'e 200 iade.
        assertEq(usdc.balanceOf(dave), daveBefore + AMOUNT);
        assertEq(usdc.balanceOf(alice), aliceBefore + 200e6, "Alice'in kullanilmayan 200'u iade");
        assertEq(usdc.balanceOf(address(ciro)), ciro.treasury(), "kontratta teminat kalmamali");
    }

    /// Vade dolmadan temerrüt talep edilemez.
    function test_ClaimDefault_RevertsBeforeMaturity() public {
        uint256 id = _issue();
        vm.prank(alice);
        vm.expectRevert(CiroProtocol.NotMatured.selector);
        ciro.claimDefault(id);
    }

    /// Temerrüdü yalnızca senedin o anki sahibi talep edebilir.
    function test_ClaimDefault_OnlyHolder() public {
        uint256 id = _issue();
        vm.warp(block.timestamp + 3 minutes);
        vm.prank(eve);
        vm.expectRevert(CiroProtocol.NotHolder.selector);
        ciro.claimDefault(id);
    }

    // ------------------------------------------------------------------
    // 7) KISMİ KARŞILAMA (SHORTFALL)
    // ------------------------------------------------------------------

    /// Varsayılan %20 oranında: Alice → Bob ciro, Bob finansöre satar.
    /// Toplam teminat 400, borç 1.000. Vade geçer: finansör 400 tahsil eder,
    /// 600 mUSDC karşılanamaz (shortfall) ve olayda raporlanır.
    function test_ClaimDefault_ReportsShortfall() public {
        uint256 id = _issue();
        vm.prank(alice);
        ciro.endorse(id, bob);
        vm.prank(bob);
        ciro.listForFinancing(id, 950e6);
        vm.prank(fin);
        ciro.buyNote(id);

        uint256 finBefore = usdc.balanceOf(fin);
        vm.warp(block.timestamp + 3 minutes);

        vm.expectEmit(true, false, false, true, address(ciro));
        emit CiroProtocol.NoteDefaulted(id, 400e6, 600e6);
        vm.prank(fin);
        ciro.claimDefault(id);

        assertEq(usdc.balanceOf(fin), finBefore + 400e6, "finansor 400 almali");
        assertEq(ciro.getCollaterals(id)[0], 0);
        assertEq(ciro.getCollaterals(id)[1], 0);
    }

    /// Hiç ciro edilmemiş senette teminat yok: tahsilat 0, eksik = tutarın tamamı.
    function test_ClaimDefault_NoEndorsersFullShortfall() public {
        uint256 id = _issue();
        vm.warp(block.timestamp + 3 minutes);
        vm.expectEmit(true, false, false, true, address(ciro));
        emit CiroProtocol.NoteDefaulted(id, 0, AMOUNT);
        vm.prank(alice);
        ciro.claimDefault(id);
    }

    // ------------------------------------------------------------------
    // 8) STANDART TRANSFER ENGELİ
    // ------------------------------------------------------------------

    /// Senet ERC-721 olsa da transferFrom / safeTransferFrom ile gönderilemez;
    /// yalnızca endorse ve buyNote ile el değiştirir (ciro geçmişi bozulmasın diye).
    function test_StandardTransfersAreBlocked() public {
        uint256 id = _issue();
        vm.startPrank(alice);
        vm.expectRevert(CiroProtocol.TransfersDisabled.selector);
        ciro.transferFrom(alice, bob, id);

        vm.expectRevert(CiroProtocol.TransfersDisabled.selector);
        ciro.safeTransferFrom(alice, bob, id);

        // Onay verilse bile onaylanan kişi de transfer edemez
        ciro.approve(bob, id);
        vm.stopPrank();
        vm.prank(bob);
        vm.expectRevert(CiroProtocol.TransfersDisabled.selector);
        ciro.transferFrom(alice, bob, id);

        assertEq(ciro.ownerOf(id), alice, "senet yerinde kalmali");
    }

    // ------------------------------------------------------------------
    // 10) TAM SENARYO
    // ------------------------------------------------------------------

    /// Finansör aldığı senedi tekrar ciro edebilir; ilanı iptal edince durum Financed'a döner.
    function test_FinancedNoteCanBeRelistedAndCancelled() public {
        uint256 id = _issue();
        vm.prank(alice);
        ciro.listForFinancing(id, 950e6);
        vm.prank(fin);
        ciro.buyNote(id);

        vm.startPrank(fin);
        ciro.listForFinancing(id, 960e6);
        ciro.cancelListing(id);
        vm.stopPrank();
        assertEq(uint8(ciro.getNote(id).status), uint8(CiroProtocol.Status.Financed));
    }
}

// ----------------------------------------------------------------------
// 9) YENİDEN GİRİŞ (REENTRANCY) KORUMASI
// ----------------------------------------------------------------------

/// Kötü niyetli token: transfer sırasında protokolü tekrar çağırmaya çalışır
/// (ör. aynı senedi ikinci kez "repay" ya da "claimDefault"). Denemenin sonucunu kaydeder.
contract ReentrantToken is ERC20 {
    CiroProtocol public target;
    bool public armed;
    uint256 public noteId;
    bytes public reentryError;
    bool public reentrySucceeded;
    bool public attempted;

    constructor() ERC20("Evil", "EVIL") {}

    function mint(address to, uint256 amt) external {
        _mint(to, amt);
    }

    function arm(CiroProtocol t, uint256 id) external {
        target = t;
        noteId = id;
        armed = true;
    }

    function _update(address from, address to, uint256 value) internal override {
        super._update(from, to, value);
        if (armed && !attempted) {
            attempted = true;
            try target.repay(noteId) {
                reentrySucceeded = true;
            } catch (bytes memory err) {
                reentryError = err;
            }
        }
    }
}

contract CiroReentrancyTest is Test {
    /// Ödeme sırasında token protokolü yeniden çağırır. ReentrancyGuard bu içteki çağrıyı
    /// "ReentrancyGuardReentrantCall" hatasıyla reddetmeli; senet yalnızca bir kez ödenmiş olmalı.
    function test_ReentrancyIsBlocked() public {
        address debtor = makeAddr("debtor");
        address alice = makeAddr("alice");

        ReentrantToken evil = new ReentrantToken();
        CiroProtocol ciro = new CiroProtocol(IERC20(address(evil)));

        evil.mint(debtor, 10_000e6);
        evil.mint(address(evil), 10_000e6); // tokenın kendi bakiyesi (içteki repay için)
        vm.prank(debtor);
        evil.approve(address(ciro), type(uint256).max);
        vm.prank(address(evil));
        evil.approve(address(ciro), type(uint256).max);

        vm.prank(debtor);
        uint256 id = ciro.issueNote(alice, 1_000e6, uint64(block.timestamp + 120));

        evil.arm(ciro, id);
        vm.prank(debtor);
        ciro.repay(id);

        assertTrue(evil.attempted(), "saldiri denenmis olmali");
        assertFalse(evil.reentrySucceeded(), "yeniden giris basarisiz olmali");
        assertEq(
            bytes4(evil.reentryError()),
            ReentrancyGuard.ReentrancyGuardReentrantCall.selector,
            "ReentrancyGuard tarafindan durdurulmali"
        );
        assertEq(evil.balanceOf(alice), 1_000e6, "alice yalnizca bir kez odenmeli");
        (uint256 paid,) = ciro.creditOf(debtor);
        assertEq(paid, 1);
    }
}
