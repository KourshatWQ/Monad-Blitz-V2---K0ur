import React from "react";
import Link from "next/link";
import { LatestNoteLink } from "@/components/LatestNoteLink";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Clock,
  FileCheck2,
  FileWarning,
  Layers,
  Lock,
  Scale,
  ShieldCheck,
  Zap,
} from "lucide-react";

const PROBLEMS = [
  {
    icon: Clock,
    title: "Esnafın Elinde Bekleyen Senetler",
    description:
      "30, 60 veya 90 gün vadeli ticari senetler vade gününe kadar işletme sermayesini kilitler. KOBİ'ler alacakları olduğu halde nakit sıkışıklığı yaşar.",
  },
  {
    icon: FileWarning,
    title: "Sahte Senet ve Şeffaflık Eksikliği",
    description:
      "Kağıt senetlerde imza doğrulaması, önceki cirantaların güvenirliği ve borçlunun geçmiş ödeme sicili tek bir güvenilir kaynakta izlenemez.",
  },
  {
    icon: Scale,
    title: "Aylarca Süren Tahsilat Süreçleri",
    description:
      "Senet vadesinde ödenmediğinde ciro zincirindeki cirantalara rücu etmek; protesto, icra ve dava süreçleriyle aylar sürer ve ciddi maliyet doğurur.",
  },
];

const HOW_IT_WORKS = [
  {
    step: "01",
    icon: FileCheck2,
    title: "Senet Düzenle",
    description:
      "Borçlu; lehtar adresi, mUSDC tutarı ve vade tarihini belirleyerek senedi Monad üzerinde tekil kimlikle oluşturur.",
  },
  {
    step: "02",
    icon: Lock,
    title: "Teminatla Ciro Et",
    description:
      "Senet sahibi, protokol oranında mUSDC teminat kilitleyerek senedi kendi tedarikçisine veya başka bir tarafa güvenle ciro eder.",
  },
  {
    step: "03",
    icon: Building2,
    title: "Kurum Pazarında Nakde Çevir",
    description:
      "Senet sahibi isterse senedi listeler. Yalnızca protokol onaylı lisanslı finans kurumları iskontolu satın alır; satıcı nakdini anında alır.",
  },
  {
    step: "04",
    icon: Zap,
    title: "Vadede Ödeme veya Otomatik Rücu",
    description:
      "Borçlu vadede öderse tüm teminatlar otomatik iade edilir. Ödemezse akıllı kontrat ciro zincirinde sondan başa ilerleyerek teminatlardan tahsilat yapar.",
  },
];

const PREVIEW_CHAIN = [
  { role: "Borçlu", addr: "0x11A4...90B2", detail: "120.000 mUSDC" },
  { role: "Lehtar", addr: "0x22C8...41E7", detail: "48.000 Teminat" },
  { role: "Ciranta 1", addr: "0x33D1...77A4", detail: "48.000 Teminat" },
  { role: "Ciranta 2", addr: "0x44E9...55C1", detail: "48.000 Teminat" },
  { role: "Finans Kurumu", addr: "0x9A4F...D8B1", detail: "Anında İskonto" },
];

export default function LandingPage() {
  return (
    <div className="relative overflow-hidden">
      {/* Subtle background grid and emerald radial */}
      <div className="pointer-events-none absolute inset-0 bg-fintech-grid opacity-70" />
      <div className="pointer-events-none absolute -top-40 left-1/2 h-[420px] w-[780px] -translate-x-1/2 rounded-full bg-emerald-500/[0.07] blur-3xl" />

      {/* HERO */}
      <section className="relative mx-auto max-w-7xl px-4 pb-20 pt-16 sm:px-6 sm:pt-24 lg:px-8">
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            Monad Testnet · Zincir Üstü Ticari Senet Protokolü
          </div>

          <h1 className="mt-6 text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-6xl leading-[1.08]">
            Türk usulü cirolu senet,{" "}
            <span className="text-emerald-400">akıllı kontrat</span> güvencesinde.
          </h1>

          <p className="mt-6 max-w-2xl text-base leading-relaxed text-zinc-400 sm:text-lg">
            Ciro; borçlunun dijital senet düzenlediği, her cirantanın teminat kilitleyerek devir
            yaptığı ve yalnızca onaylı finans kurumlarının iskontolu alımla anında likidite
            sağladığı yeni nesil ticari alacak altyapısıdır.
          </p>

          <div className="mt-9 flex flex-wrap items-center gap-3.5">
            <Link
              href="/app"
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-6 py-3.5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400"
            >
              Uygulamaya Gir
              <ArrowRight className="h-4 w-4" />
            </Link>
            <LatestNoteLink className="inline-flex items-center gap-2 rounded-lg border border-white/[0.12] bg-[#0F131A] px-5 py-3.5 text-sm font-medium text-zinc-200 transition hover:border-white/[0.22] hover:bg-[#141A24]"
              label="Son Senedin Ciro Zincirini İncele (#{id})"
            />
          </div>
        </div>

        {/* Institutional Chain Architecture Preview Card */}
        <div className="mt-14 rounded-2xl border border-white/[0.08] bg-[#0F131A]/90 p-5 sm:p-7 shadow-2xl">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] pb-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                Teminatlı Ciro Zinciri Mimarisi
              </p>
              <p className="mt-0.5 text-sm text-zinc-400">
                Borçlu ödemezse kontrat zincirde sondan başa ilerleyerek teminatlardan otomatik tahsilat yapar.
              </p>
            </div>
            <LatestNoteLink className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400 hover:text-emerald-300"
              label="Zincirdeki Son Senedi Gör (#{id}) "
              icon={<ArrowRight className="h-3.5 w-3.5" />}
            />
          </div>

          <div className="mt-6 overflow-x-auto pb-2">
            <div className="flex min-w-[680px] items-center justify-between gap-2">
              {PREVIEW_CHAIN.map((node, index) => (
                <React.Fragment key={node.role}>
                  <div className="flex-1 rounded-xl border border-white/[0.08] bg-[#141A24] p-3.5">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                      {node.role}
                    </span>
                    <p className="mt-1 font-mono-num text-xs font-semibold text-white">
                      {node.addr}
                    </p>
                    <p className="mt-1.5 font-mono-num text-[11px] text-emerald-400">
                      {node.detail}
                    </p>
                  </div>
                  {index < PREVIEW_CHAIN.length - 1 && (
                    <ArrowRight className="h-4 w-4 shrink-0 text-zinc-600" />
                  )}
                </React.Fragment>
              ))}
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-rose-500/20 bg-rose-500/[0.06] px-4 py-2.5 text-xs">
            <span className="inline-flex items-center gap-2 font-medium text-rose-300">
              <ArrowLeft className="h-3.5 w-3.5" />
              Temerrüt Anında Otomatik Rücu Yönü: Finans Kurumu ← Ciranta 2 ← Ciranta 1 ← Lehtar
            </span>
            <span className="font-mono-num text-zinc-400">
              0 gün icra bekleme · %100 zincir üstü kesinlik
            </span>
          </div>
        </div>
      </section>

      {/* PROBLEM */}
      <section className="relative border-t border-white/[0.07] bg-[#0B0E14]/70 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-emerald-400">
              Problem
            </p>
            <h2 className="mt-2.5 text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Geleneksel ticari senet, modern ticaretin hızına yetişemiyor.
            </h2>
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {PROBLEMS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-xl border border-white/[0.08] bg-[#0F131A] p-6"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/[0.08] bg-[#141A24] text-emerald-400">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-semibold text-white">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-zinc-400">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* SOLUTION */}
      <section className="relative border-t border-white/[0.07] py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-5">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-emerald-400">
                Çözüm
              </p>
              <h2 className="mt-2.5 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                Programlanabilir teminat ve lisanslı kurumsal likidite.
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-zinc-400">
                Ciro, Türk ticaret hukukundaki müteselsil ciro zinciri mantığını Monad Testnet
                üzerinde deterministik akıllı kontrat kurallarına dönüştürür.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
              <div className="rounded-xl border border-white/[0.08] bg-[#0F131A] p-5">
                <ShieldCheck className="h-5 w-5 text-emerald-400" />
                <h3 className="mt-3 text-sm font-semibold text-white">Doğrulanabilir Sicil</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
                  Her adresin ödenen ve ödenmeyen senet sayısı (`creditOf`) zincir üzerinde şeffaf
                  olarak tutulur; sahte senet üretilemez.
                </p>
              </div>
              <div className="rounded-xl border border-white/[0.08] bg-[#0F131A] p-5">
                <Layers className="h-5 w-5 text-emerald-400" />
                <h3 className="mt-3 text-sm font-semibold text-white">Teminatlı Ciro Zinciri</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
                  Her ciranta devir sırasında protokol oranında mUSDC teminat kilitler. Borçlu
                  ödediğinde tüm teminatlar kesintisiz iade edilir.
                </p>
              </div>
              <div className="rounded-xl border border-white/[0.08] bg-[#0F131A] p-5">
                <Building2 className="h-5 w-5 text-emerald-400" />
                <h3 className="mt-3 text-sm font-semibold text-white">Sadece Onaylı Kurumlar</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
                  İskontolu senet alımı yalnızca protokol tarafından yetkilendirilmiş finans
                  kurumlarına açıktır (`isFinancier`).
                </p>
              </div>
              <div className="rounded-xl border border-white/[0.08] bg-[#0F131A] p-5">
                <Zap className="h-5 w-5 text-emerald-400" />
                <h3 className="mt-3 text-sm font-semibold text-white">Sondan Başa Otomatik Tahsilat</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
                  Vade geçtiği halde ödeme yapılmazsa senet sahibi tek işlemle son cirantadan ilk
                  lehtara doğru teminatları tahsil eder.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS - 4 STEPS */}
      <section className="relative border-t border-white/[0.07] bg-[#0B0E14]/70 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-emerald-400">
              Nasıl Çalışır?
            </p>
            <h2 className="mt-2.5 text-2xl font-bold tracking-tight text-white sm:text-3xl">
              4 adımda senet düzenleme, ciro ve anında finansman.
            </h2>
          </div>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {HOW_IT_WORKS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="relative flex flex-col rounded-xl border border-white/[0.08] bg-[#0F131A] p-6"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono-num text-xs font-bold text-emerald-400">
                      ADIM {item.step}
                    </span>
                    <Icon className="h-4 w-4 text-zinc-500" />
                  </div>
                  <h3 className="mt-4 text-base font-semibold text-white">{item.title}</h3>
                  <p className="mt-2 text-xs leading-relaxed text-zinc-400">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>

          {/* CTA Banner */}
          <div className="mt-14 flex flex-col items-start justify-between gap-6 rounded-2xl border border-emerald-500/25 bg-gradient-to-r from-emerald-500/10 via-[#0F131A] to-[#0F131A] p-7 sm:flex-row sm:items-center">
            <div>
              <h3 className="text-xl font-bold text-white">
                Monad Testnet üzerinde Ciro protokolünü hemen deneyin.
              </h3>
              <p className="mt-1.5 text-sm text-zinc-400">
                Test mUSDC alın, 2 dakikalık demo vadeyle senet düzenleyin ve temerrüt tahsilatını canlı izleyin.
              </p>
            </div>
            <Link
              href="/app"
              className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-emerald-500 px-6 py-3 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400"
            >
              Uygulamaya Gir
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
