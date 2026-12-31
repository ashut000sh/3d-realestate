// Step 1 of listing a property: its details and a click on the map for the place. Owner: M3.
// Calls onSubmit(fields) with what createListing expects (docs/API.md -> LISTINGS.CREATE).
import { useState } from "react";
import { MapContainer, Marker, TileLayer, useMapEvents } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import Button from "../../components/Button.jsx";
import MapName from "../../components/MapName.jsx";
import Notice from "../../components/Notice.jsx";
import PropertyFields from "../../components/PropertyFields.jsx";
import { focusFirstError } from "../../utils/focusFirstError.js";
import { MAP_PIN } from "../../utils/mapPin.js";
import { EMPTY_PROPERTY, checkProperty, filledIn } from "../../utils/propertyForm.js";

const KATHMANDU = [27.7172, 85.324];

// Puts the pin where the user clicks
function ClickToPlace({ onPick }) {
  useMapEvents({ click: (event) => onPick(event.latlng) });
  return null;
}

export default function PropertyForm({ onSubmit, busy, error }) {
  const [form, setForm] = useState(EMPTY_PROPERTY);
  const [checked, setChecked] = useState(false); // from the first try on, errors follow the typing
  const errors = checked ? checkProperty(form) : {};
  const [place, setPlace] = useState(null); // { lat, lng }

  function handleSubmit(event) {
    event.preventDefault();
    setChecked(true);
    if (Object.keys(checkProperty(form)).length > 0) return focusFirstError(event.currentTarget);
    onSubmit({ ...filledIn(form), lat: place?.lat, lng: place?.lng });
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      <PropertyFields form={form} errors={errors} onChange={setForm} />
      <div>
        <h3 className="label">
          Location on the map <span className="font-normal text-muted">(optional)</span>
        </h3>
        <p className="mb-2 text-sm text-muted">
          {place
            ? "The pin marks your property. Click somewhere else to move it."
            : "Click the location of your property on the map, so that buyers can find it more easily."}
        </p>
        <div className="isolate overflow-hidden rounded-card ring-1 ring-control/50">
          <MapContainer
            center={KATHMANDU}
            zoom={12}
            className="h-80 w-full cursor-crosshair lg:h-96"
          >
            <MapName label="Map to mark your property" />
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <ClickToPlace onPick={setPlace} />
            {place && <Marker position={place} icon={MAP_PIN} />}
          </MapContainer>
        </div>
      </div>
      {error && <Notice tone="danger">{error}</Notice>}
      <div className="flex justify-end">
        <Button type="submit" loading={busy} className="max-sm:w-full">
          Save and continue
        </Button>
      </div>
    </form>
  );
}
