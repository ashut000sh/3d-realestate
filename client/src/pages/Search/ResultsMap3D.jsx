// The map of the results in 3D: a price tag on a stem over every home, hills and houses around it.
// Homes whose tags would cover each other share one ("6 homes"): pressing it flies closer.
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Map3D from "../../components/map3d/Map3D.jsx";
import MapMarker from "../../components/map3d/MapMarker.jsx";
import { boundsOf, screenPlace, whenReady } from "../../components/map3d/camera.js";
import { useMap3D } from "../../components/map3d/mapContext.js";
import Icon from "../../components/Icon.jsx";
import Photo from "../../components/Photo.jsx";
import { ROUTES, buildRoute } from "../../constants/routes.js";
import { formatCompactPrice, formatPrice } from "../../utils/formatPrice.js";
import { mediaUrl } from "../../utils/mediaUrl.js";
import { CLOSEST_ZOOM, NEPAL, TAG, TOGETHER, groupByPlace, tagColors, typePoint } from "./tags.js";

const FLY_MS = 1400;
const CARD_ROOM = 350; // pixels an open card needs above its point, with the buttons over the map
const TAG_ROOM = { x: 100, y: 54 }; // pixels one tag needs, with its stem
const NEPAL_VIEW = { center: [NEPAL.lng, NEPAL.lat], zoom: 6.2 };
const ONE_HOME_ZOOM = 15.5;

// Changes only when the homes change
const keyOf = (points) => points.map(({ id }) => id).join(",");

// Flies to where every home of the chosen place can be seen
function FlyTo({ points }) {
  const { map, view } = useMap3D();
  const key = keyOf(points);

  useEffect(() => {
    return whenReady(map, () => {
      const how = { ...view(), duration: FLY_MS };
      if (points.length === 0) return map.easeTo({ ...NEPAL_VIEW, ...how });
      if (points.length === 1) {
        const center = [points[0].lng, points[0].lat];
        return map.easeTo({ center, zoom: ONE_HOME_ZOOM, ...how });
      }
      // Room for the buttons above, the legend below and the map's own buttons
      const wide = map.getContainer().clientWidth > 640;
      return map.fitBounds(boundsOf(points), {
        padding: wide
          ? { top: 130, right: 110, bottom: 90, left: 70 }
          : { top: 110, right: 76, bottom: 40, left: 44 },
        maxZoom: ONE_HOME_ZOOM,
        ...how,
      });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, view, key]);

  return null;
}

// The stem between a tag and its point on the ground
const Stem = () => (
  <span className="mx-auto block h-4 w-0.5 bg-void ring-1 ring-white/70" aria-hidden="true" />
);

function Tag({ colors, active, children, ...props }) {
  return (
    <span data-active={active ? "" : undefined} className="group/tag block">
      <button type="button" className={`${TAG} ${colors} tabular-nums`} {...props}>
        {children}
      </button>
      <Stem />
    </span>
  );
}

// The card of a pressed tag. It lies above all tags
function Card({ onClose, children }) {
  return (
    <div className="absolute bottom-full left-1/2 mb-2 w-64 -translate-x-1/2 animate-drop rounded-card bg-surface p-2 text-left text-text shadow-lift ring-1 ring-ink/5">
      {children}
      <button
        type="button"
        aria-label="Close"
        onClick={onClose}
        className="absolute top-3 right-3 flex h-11 w-11 items-center justify-center rounded-full bg-surface/85 transition-colors hover:bg-surface"
      >
        <Icon name="x" className="h-5 w-5" />
      </button>
    </div>
  );
}

function HomeTag({ listing, active, open, onOpen, onActive }) {
  const name = `${listing.title}, ${formatPrice(listing.price, listing.type)}`;
  return (
    <MapMarker
      lat={listing.lat}
      lng={listing.lng}
      anchor="bottom"
      above={open ? 30 : active ? 20 : 1}
    >
      <div className="relative">
        {open && (
          <Card onClose={() => onOpen(null)}>
            <Photo
              src={mediaUrl(listing.coverImageUrl)}
              alt=""
              className="aspect-2/1 w-full rounded-photo object-cover"
            />
            <div className="px-2 pt-3">
              <p className="text-base font-semibold tabular-nums">
                {formatPrice(listing.price, listing.type)}
              </p>
              <p className="text-sm">{listing.title}</p>
              <Link
                to={buildRoute(ROUTES.LISTING, { id: listing.id })}
                className="link inline-flex min-h-11 items-center text-sm"
              >
                View this home
              </Link>
            </div>
          </Card>
        )}
        <Tag
          colors={tagColors(listing)}
          active={active || open}
          title={name}
          aria-label={name}
          aria-expanded={open}
          onClick={() => onOpen(open ? null : listing.id)}
          onMouseEnter={() => onActive(listing.id)}
          onMouseLeave={() => onActive(null)}
        >
          <span className={typePoint(listing.type)} />
          {formatCompactPrice(listing.price)}
        </Tag>
      </div>
    </MapMarker>
  );
}

// One tag for several homes that are close together
function SharedTag({ homes, active, open, onOpen }) {
  const { map, view } = useMap3D();
  const key = homes.map((home) => home.id).join("-");
  const middle = (axis) => homes.reduce((sum, home) => sum + home[axis], 0) / homes.length;
  // The same address, or nearly: coming closer would never tell them apart, so they are listed
  const closest = { ...view(), zoom: CLOSEST_ZOOM };
  const onePlace = groupByPlace(homes, (home) => screenPlace(home, closest), TAG_ROOM).length === 1;

  function press(event) {
    if (onePlace) return onOpen(open ? null : key);
    map.fitBounds(boundsOf(homes), {
      padding: { top: 140, right: 120, bottom: 90, left: 90 },
      maxZoom: CLOSEST_ZOOM,
      ...view(),
      duration: FLY_MS,
    });
    // The pressed tag is gone. With the keyboard one goes on from the map
    if (event.detail === 0) map.getCanvas().focus({ preventScroll: true });
  }

  return (
    <MapMarker
      lat={middle("lat")}
      lng={middle("lng")}
      anchor="bottom"
      above={open ? 30 : active ? 20 : 2}
    >
      <div className="relative">
        {open && (
          <Card onClose={() => onOpen(null)}>
            <ul className="px-2 pr-12">
              {homes.map((home) => (
                <li key={home.id}>
                  <Link
                    to={buildRoute(ROUTES.LISTING, { id: home.id })}
                    className="link inline-flex min-h-11 items-center text-sm"
                  >
                    {home.title}, {formatPrice(home.price, home.type)}
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        )}
        <Tag
          colors={TOGETHER}
          active={active || open}
          title={`${homes.length} homes close together`}
          aria-expanded={onePlace ? open : undefined}
          onClick={press}
        >
          {homes.length} homes
        </Tag>
      </div>
    </MapMarker>
  );
}

const cameraOf = (map) => ({
  zoom: map.getZoom(),
  pitch: map.getPitch(),
  bearing: map.getBearing(),
});

// Every home's tag, put together again after each move of the map
// place: the chosen part of Nepal. Another one closes the open card
function Tags({ listings, place, active, onActive, onChoose }) {
  const { map } = useMap3D();
  const [camera, setCamera] = useState(() => cameraOf(map));
  const [card, setCard] = useState({ place, tag: null }); // the tag whose card shows
  const open = card.place === place ? card.tag : null;
  const setOpen = (tag) => setCard({ place, tag });

  useEffect(() => {
    const look = () => setCamera(cameraOf(map));
    const close = () => setCard({ place: null, tag: null });
    map.on("moveend", look);
    map.on("click", close);
    return () => {
      map.off("moveend", look);
      map.off("click", close);
    };
  }, [map]);

  function openHome(id) {
    setOpen(id);
    if (id === null) return;
    onChoose(id);
    // The home comes to the middle, or as far below it as its card needs
    const { lat, lng } = listings.find((listing) => listing.id === id);
    const half = map.getContainer().clientHeight / 2;
    const down = Math.min(half - 40, Math.max(0, CARD_ROOM - half));
    map.easeTo({ center: [lng, lat], offset: [0, down], duration: 700 });
  }

  return groupByPlace(listings, (listing) => screenPlace(listing, camera), TAG_ROOM).map(
    ({ homes }) => {
      const key = homes.map((home) => home.id).join("-");
      return homes.length === 1 ? (
        <HomeTag
          key={key}
          listing={homes[0]}
          active={active === homes[0].id}
          open={open === homes[0].id}
          onOpen={openHome}
          onActive={onActive}
        />
      ) : (
        <SharedTag
          key={key}
          homes={homes}
          active={homes.some((home) => home.id === active)}
          open={open === key}
          onOpen={setOpen}
        />
      );
    },
  );
}

export default function ResultsMap3D({
  listings,
  points,
  active,
  onActive,
  onChoose,
  onFail,
  className,
}) {
  return (
    <Map3D
      label="Map with the homes you see in the list"
      start={NEPAL_VIEW}
      onFail={onFail}
      className={className}
    >
      <Tags
        listings={listings}
        place={keyOf(points)}
        active={active}
        onActive={onActive}
        onChoose={onChoose}
      />
      <FlyTo points={points} />
    </Map3D>
  );
}
