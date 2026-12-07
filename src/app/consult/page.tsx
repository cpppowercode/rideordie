import type { Metadata } from "next";
import { ChannelTalkOpenButton } from "@/components/feedback/ChannelTalkOpenButton";
import {
  CONSULT_BUTTON_LABEL,
  CONSULT_DESCRIPTION,
  CONSULT_INTRO,
  CONSULT_PATH,
  CONSULT_RESORTS,
  CONSULT_TITLE,
} from "@/lib/consult";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = {
  ...pageMetadata({
    title: CONSULT_TITLE,
    description: CONSULT_DESCRIPTION,
    path: CONSULT_PATH,
  }),
};

export default function ConsultPage() {
  return (
    <section
      className="bg-snow"
      data-testid="consult-page"
    >
      <div className="mx-auto flex min-h-[calc(100svh-8rem)] max-w-3xl flex-col justify-center px-5 py-16 md:py-24">
        <p className="eyebrow">라이드올다이</p>
        <h1 className="mt-3 text-[32px] font-semibold leading-tight tracking-[-0.02em] text-ink md:text-[44px]">
          {CONSULT_TITLE}
        </h1>
        <p className="mt-4 max-w-xl text-[17px] leading-7 text-muted">
          {CONSULT_INTRO}
        </p>

        <ul
          className="mt-8 flex flex-wrap gap-2"
          data-testid="consult-resorts"
        >
          {CONSULT_RESORTS.map((name) => (
            <li
              key={name}
              className="rounded-[10px] border border-line bg-white px-3.5 py-2 text-[15px] font-medium text-ink"
            >
              {name}
            </li>
          ))}
        </ul>

        <div className="mt-10">
          <ChannelTalkOpenButton
            className="btn-primary w-full px-8 text-[18px] sm:w-auto sm:min-w-[220px]"
            data-testid="consult-open"
          >
            {CONSULT_BUTTON_LABEL}
          </ChannelTalkOpenButton>
        </div>
      </div>
    </section>
  );
}
