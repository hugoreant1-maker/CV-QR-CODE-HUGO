import { useState } from "react";
import { Download, Eye, EyeOff } from "lucide-react";
import { WON_PROFILE } from "../data/wonProfile";

export function WonProfileSection() {
  const [showPdfPreview, setShowPdfPreview] = useState(false);

  return (
    <section id="profil" className="border-t border-[#E5DEC9] py-16">
      <div className="mx-auto max-w-5xl px-6">
        <div className="flex flex-col gap-6 border-b border-[#E5DEC9] pb-10 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs tracking-[0.14em] uppercase text-[#6B655B]">
              Dossier de référence · {WON_PROFILE.location}
            </p>
            <h2 className="mt-2 font-editorial text-4xl font-medium tracking-tight text-[#1C1917]">
              {WON_PROFILE.fullName}
            </h2>
            <p className="mt-1 text-sm font-medium text-[#1E3A5F]">
              {WON_PROFILE.title}
            </p>
            <p className="mt-4 text-[15px] leading-relaxed text-[#4A453E]">
              {WON_PROFILE.summary}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setShowPdfPreview((prev) => !prev)}
              className="inline-flex items-center gap-2 rounded-md border border-[#D4CCB8] bg-[#FAF7F2] px-4 py-2 text-xs font-medium text-[#1C1917] hover:bg-[#F3EFE6] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A5F]"
            >
              {showPdfPreview ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              {showPdfPreview ? "Masquer le CV" : "Aperçu du CV"}
            </button>
            <a
              href={WON_PROFILE.cvUrl}
              download="CV_Hugo_Reant.pdf"
              className="inline-flex items-center gap-2 rounded-md bg-[#1C1917] px-4 py-2 text-xs font-medium text-[#FAF7F2] hover:bg-[#332E2A] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A5F]"
            >
              <Download className="h-3.5 w-3.5" />
              Télécharger le CV
            </a>
          </div>
        </div>

        {showPdfPreview && (
          <div className="mt-8 overflow-hidden rounded-lg border border-[#E5DEC9] bg-[#F3EFE6]">
            <iframe
              src={WON_PROFILE.cvUrl}
              title="Curriculum Vitae de Hugo Réant"
              className="h-[620px] w-full"
            />
          </div>
        )}

        <div className="mt-12 grid grid-cols-1 gap-12 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <h3 className="font-editorial text-2xl font-medium text-[#1C1917]">
              Expériences professionnelles
            </h3>
            <div className="mt-6 divide-y divide-[#E5DEC9]">
              {WON_PROFILE.experiences.map((exp, idx) => (
                <article key={`${exp.company}-${idx}`} className="py-5 first:pt-0">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h4 className="text-base font-semibold text-[#1C1917]">
                      {exp.company} — {exp.role}
                    </h4>
                    <span className="text-xs tabular-nums text-[#6B655B]">
                      {exp.period}
                    </span>
                  </div>
                  <ul className="mt-2.5 space-y-1.5 text-sm leading-relaxed text-[#4A453E]">
                    {exp.highlights.map((item, hIdx) => (
                      <li key={hIdx}>{item}</li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5">
            <h3 className="font-editorial text-2xl font-medium text-[#1C1917]">
              Formation
            </h3>
            <div className="mt-6 divide-y divide-[#E5DEC9]">
              {WON_PROFILE.education.map((edu, idx) => (
                <article key={`${edu.school}-${idx}`} className="py-5 first:pt-0">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h4 className="text-base font-semibold text-[#1C1917]">
                      {edu.school}
                    </h4>
                    <span className="text-xs tabular-nums text-[#6B655B]">
                      {edu.period}
                    </span>
                  </div>
                  <p className="mt-1 text-sm font-medium text-[#1E3A5F]">
                    {edu.program}
                  </p>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#4A453E]">
                    {edu.detail}
                  </p>
                </article>
              ))}
            </div>

            <div className="mt-10 border-t border-[#E5DEC9] pt-8">
              <h3 className="font-editorial text-2xl font-medium text-[#1C1917]">
                Compétences et certifications
              </h3>
              <p className="mt-4 text-sm leading-loose text-[#4A453E]">
                {WON_PROFILE.skills.join(" · ")}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
