import posterImage from "@/assets/eran-ko-products.png";
import flipcardsImage from "@/assets/yoruba-flipcards.png";
import { ParallaxRow } from "@/app/components/ParallaxRow";
import { voteForNextProduct, type NextProductId } from "@/config/nextProducts";

type ComingNextCard = {
  id: NextProductId;
  title: string;
  description: string;
  image: string;
  background: string;
  /** Same colour as `background`, fully transparent, so the image fades in behind the text. */
  fade: string;
};

const cards: ComingNextCard[] = [
  {
    id: "flipcards",
    title: "Flipcards",
    description: "Everyday Yoruba words on cards to flip and say together.",
    image: flipcardsImage,
    background: "#fcffe5",
    fade: "#fcffe500",
  },
  {
    id: "poster",
    title: "Poster",
    description: "Everyday Yoruba words for the wall, to point at and say.",
    image: posterImage,
    background: "#effefb",
    fade: "#effefb00",
  },
];

function Card({ id, title, description, image, background, fade }: ComingNextCard) {
  return (
    <article className="relative h-[280px] w-full overflow-clip rounded-[8px]" style={{ backgroundColor: background }}>
      <img alt="" className="pointer-events-none absolute bottom-0 right-0 h-[260px] w-[400px] max-w-none object-cover" src={image} />
      <div
        className="relative flex h-full w-[313px] max-w-full flex-col items-start p-[24px]"
        style={{ backgroundImage: `linear-gradient(to right, ${background} 65%, ${fade})` }}
      >
        <p className="mb-[12px] rounded-full bg-white px-[12px] py-[4px] font-['Nunito:SemiBold',sans-serif] text-[length:var(--ara-text-small)] font-semibold leading-[1.5] text-[#554739]">In the works</p>
        <h3 className="font-['DM_Sans:Black',sans-serif] text-[length:var(--ara-text-heading-medium)] font-black leading-none tracking-[var(--ara-tracking-heading-medium)] text-[#4f690b]">{title}</h3>
        <p className="mt-[12px] max-w-[210px] font-['Nunito:Regular',sans-serif] text-[length:var(--ara-text-small)] leading-[1.5] text-[#554739]">{description}</p>
        <button
          type="button"
          onClick={() => voteForNextProduct(id)}
          aria-label={`I’d use this first: ${title}`}
          className="mt-auto min-h-[44px] cursor-pointer rounded-[11px] border border-[#00786d] bg-white px-[16px] font-['Inter:Semi_Bold',sans-serif] text-[length:var(--ara-text-small)] font-semibold text-[#006057] hover:bg-[#eaf8f5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00a193]"
        >
          I’d use this first
        </button>
      </div>
    </article>
  );
}

/** Products still being made, shown below the book. Each card is a vote for what to make next. */
export function ComingNext() {
  return (
    <section className="flex w-full shrink-0 flex-col gap-[17px] px-[24px]" aria-labelledby="coming-next-title">
      <div>
        <h2 id="coming-next-title" className="font-['DM_Sans:Bold',sans-serif] text-[length:var(--ara-text-heading-medium)] font-bold leading-none tracking-[var(--ara-tracking-heading-medium)] text-[#2d251d]">Coming next</h2>
        <p className="mt-[8px] font-['Nunito:Regular',sans-serif] text-[length:var(--ara-text-body)] leading-[1.5] text-[#554739]">We’re making these after the book. Which would you use first?</p>
      </div>
      <ParallaxRow className="flex w-full flex-wrap gap-[24px]" itemClassName="flex flex-[1_1_300px] min-w-0">
        {cards.map((card) => <Card key={card.id} {...card} />)}
      </ParallaxRow>
    </section>
  );
}
