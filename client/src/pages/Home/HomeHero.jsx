// The first screen of the home page: one photo from edge to edge, the title in its sky, the search
// at its foot. Under it stands what the photo shows.
// The pictures: client/public/home/house-*.webp. The tall one, for phones, has more sky for the title.
import { Link } from "react-router-dom";
import Icon from "../../components/Icon.jsx";
import { ROUTES, buildRoute } from "../../constants/routes.js";
import HomeSearch from "./HomeSearch.jsx";
import { SHOWN_HOME } from "./shownHome.js";

// home: the listing in the photo, once it is loaded (and if this site has it)
export default function HomeHero({ home }) {
  return (
    <>
      <section aria-labelledby="home-title" className="relative isolate">
        <picture className="absolute inset-0 -z-10 bg-subtle max-lg:bottom-24">
          <source
            media="(min-width: 1024px)"
            srcSet="/home/house-1280.webp 1280w, /home/house-1920.webp 1920w"
            sizes="100vw"
          />
          <img
            src="/home/house-tall-780.webp"
            srcSet="/home/house-tall-780.webp 780w, /home/house-tall-1170.webp 1170w"
            sizes="100vw"
            alt="Three-storey brick house with carved timber windows, seen from the street"
            fetchPriority="high"
            className="h-full w-full object-cover object-bottom lg:object-[50%_35%]"
          />
        </picture>
        <div className="wrap flex min-h-[max(38rem,100svh)] flex-col pt-26 pb-4 lg:h-[min(100svh,62rem)] lg:min-h-[42rem] lg:pb-10 xl:pt-32 xl:max-[88rem]:pt-28">
          <h1 id="home-title" className="font-display text-display font-normal text-ink">
            See the home
            <br />
            before you visit
          </h1>
          <p className="mt-4 max-w-72 text-lg text-ink lg:max-w-[clamp(16rem,23vw,21rem)] lg:max-xl:text-base xl:mt-5">
            Homes for sale, for rent and for short stays in Nepal.
          </p>
          <div className="mt-auto">
            <HomeSearch />
          </div>
        </div>
      </section>
      <div className="wrap">
        <p className="flex flex-wrap items-center justify-between gap-x-8 border-b border-border py-3 text-sm text-muted">
          <span className="py-2 text-balance">
            <span className="font-medium text-text max-sm:block">{SHOWN_HOME}.</span> Sample home,
            made in Blender. Not a real scan or a real property.
          </span>
          {home && (
            <Link
              to={buildRoute(ROUTES.TOUR, { id: home.id })}
              className="link inline-flex h-11 items-center gap-2 rounded-md"
            >
              <Icon name="cube" className="h-5 w-5" /> Open the sample tour
            </Link>
          )}
        </p>
      </div>
    </>
  );
}
