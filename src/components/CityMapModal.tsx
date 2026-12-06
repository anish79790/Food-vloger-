import { Car, CheckCircle2, Home, Lock, MapPin, Navigation, X } from 'lucide-react';
import { FOOD_OFFERS } from '../data/gameData';
import {
  CITY_LAYOUT,
  CITY_MAP_BUILDINGS,
  computeRoadRoute,
  MapTelemetry,
} from '../three/FoodWorldEngine';
import { FoodOffer } from '../types/game';
import cityMapArtUrl from '../assets/images/indian_city_map_artwork_1796502138163.jpg';

interface CityMapModalProps {
  telemetry: MapTelemetry;
  playerLevel: number;
  activeOfferId: string | null;
  completedOfferIds: string[];
  onSelectWaypoint: (offer: FoodOffer) => void;
  onClose: () => void;
}

export function CityMapModal({
  telemetry,
  playerLevel,
  activeOfferId,
  completedOfferIds,
  onSelectWaypoint,
  onClose,
}: CityMapModalProps) {
  const activeOffer = FOOD_OFFERS.find((o) => o.id === activeOfferId) ?? null;
  const activeOfferNum = activeOffer
    ? FOOD_OFFERS.findIndex((o) => o.id === activeOffer.id) + 1
    : null;
  const playerDeg = (-telemetry.heading * 180) / Math.PI;

  const gpsPoints = activeOffer
    ? computeRoadRoute(telemetry.x, telemetry.z, activeOffer.worldX, activeOffer.worldZ)
        .map(([px, pz]) => `${px.toFixed(1)},${pz.toFixed(1)}`)
        .join(' ')
    : null;

  const activeDist = activeOffer
    ? Math.round(Math.hypot(activeOffer.worldX - telemetry.x, activeOffer.worldZ - telemetry.z))
    : null;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/68 p-2.5 sm:p-4">
      <div className="flex max-h-[88%] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-amber-400/25 bg-[#0E131D]/96 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 bg-[#121826] px-4 py-2.5">
          <div>
            <h2 className="font-display text-base sm:text-lg font-extrabold tracking-tight text-[#F6F1E7]">
              City Satellite GPS &amp; Numbered Food Vendors
            </h2>
            <p className="text-[11px] text-[#B9B3A7]">
              Current Zone: <span className="font-semibold text-amber-300">{telemetry.district}</span>
              <span className="mx-1.5 text-white/25">·</span>
              Tap any numbered pin (<span className="font-mono font-bold text-amber-300">#1–#{FOOD_OFFERS.length}</span>) to plot road GPS
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close City Map"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/12 bg-[#1A202E] text-white/80 hover:border-amber-400/50 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body: Left Illustrated Satellite GPS Map + Right Numbered Vendor Directory */}
        <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 overflow-hidden p-3 sm:grid-cols-[1.28fr_1fr]">
          {/* Interactive Illustrated Satellite Map */}
          <div className="flex flex-col overflow-hidden rounded-xl border border-amber-400/22 bg-[#0A1019]">
            <div className="relative flex-1 min-h-[230px] w-full overflow-hidden">
              <svg
                viewBox="-110 -134 220 236"
                className="h-full w-full block"
                role="img"
                aria-label="Interactive Illustrated City GPS Map"
              >
                {/* Illustrated Satellite Cartographic Terrain Backdrop */}
                <rect x={-110} y={-134} width={220} height={236} fill="#101823" />
                <image
                  href={cityMapArtUrl}
                  x={-110}
                  y={-134}
                  width={220}
                  height={236}
                  preserveAspectRatio="xMidYMid slice"
                  opacity={0.46}
                />

                {/* Subtle Tactical Sector Grid */}
                {[-80, -40, 0, 40, 80].map((gx) => (
                  <line
                    key={`gx-${gx}`}
                    x1={gx}
                    y1={-134}
                    x2={gx}
                    y2={102}
                    stroke="#FDE68A"
                    strokeOpacity={0.05}
                    strokeWidth={0.5}
                  />
                ))}
                {[-120, -80, -40, 0, 40, 80].map((gz) => (
                  <line
                    key={`gz-${gz}`}
                    x1={-110}
                    y1={gz}
                    x2={110}
                    y2={gz}
                    stroke="#FDE68A"
                    strokeOpacity={0.05}
                    strokeWidth={0.5}
                  />
                ))}

                {/* District Land-Use Tint Overlay */}
                <rect x={-104} y={14} width={208} height={82} fill="#143326" fillOpacity={0.32} />
                <rect x={-104} y={-132} width={208} height={54} fill="#0F1C33" fillOpacity={0.34} />

                {/* Central City Park + Cross Pathways + Blue Fountain */}
                <rect
                  x={CITY_LAYOUT.parkRect.minX}
                  y={CITY_LAYOUT.parkRect.minZ}
                  width={CITY_LAYOUT.parkRect.maxX - CITY_LAYOUT.parkRect.minX}
                  height={CITY_LAYOUT.parkRect.maxZ - CITY_LAYOUT.parkRect.minZ}
                  rx={3}
                  fill="#1A4E31"
                  fillOpacity={0.86}
                  stroke="#34D399"
                  strokeOpacity={0.65}
                  strokeWidth={0.9}
                />
                <line x1={-15.5} y1={-52} x2={15.5} y2={-52} stroke="#475569" strokeWidth={1.8} />
                <line x1={0} y1={-63.5} x2={0} y2={-40.5} stroke="#475569" strokeWidth={1.8} />
                <circle cx={0} cy={-52} r={3.9} fill="#38BDF8" stroke="#E2E8F0" strokeWidth={0.85} />

                {/* Double-Cased Multi-Lane Road Network */}
                {CITY_LAYOUT.ewRoadsZ.map((rz) => (
                  <rect
                    key={`map-ew-case-${rz}`}
                    x={CITY_LAYOUT.minX}
                    y={rz - CITY_LAYOUT.roadWidth / 2 - 1.15}
                    width={CITY_LAYOUT.maxX - CITY_LAYOUT.minX}
                    height={CITY_LAYOUT.roadWidth + 2.3}
                    fill="#070B12"
                  />
                ))}
                {CITY_LAYOUT.nsRoadsX.map((rx) => (
                  <rect
                    key={`map-ns-case-${rx}`}
                    x={rx - CITY_LAYOUT.roadWidth / 2 - 1.15}
                    y={CITY_LAYOUT.minZ}
                    width={CITY_LAYOUT.roadWidth + 2.3}
                    height={CITY_LAYOUT.maxZ - CITY_LAYOUT.minZ}
                    fill="#070B12"
                  />
                ))}

                {/* Road Asphalt Fill + Warm Golden Lane Markings */}
                {CITY_LAYOUT.ewRoadsZ.map((rz) => (
                  <g key={`map-ew-${rz}`}>
                    <rect
                      x={CITY_LAYOUT.minX}
                      y={rz - CITY_LAYOUT.roadWidth / 2}
                      width={CITY_LAYOUT.maxX - CITY_LAYOUT.minX}
                      height={CITY_LAYOUT.roadWidth}
                      fill="#3D4B60"
                    />
                    <line
                      x1={CITY_LAYOUT.minX}
                      y1={rz}
                      x2={CITY_LAYOUT.maxX}
                      y2={rz}
                      stroke="#FDE68A"
                      strokeOpacity={0.34}
                      strokeWidth={0.6}
                      strokeDasharray="4 4"
                    />
                  </g>
                ))}
                {CITY_LAYOUT.nsRoadsX.map((rx) => (
                  <g key={`map-ns-${rx}`}>
                    <rect
                      x={rx - CITY_LAYOUT.roadWidth / 2}
                      y={CITY_LAYOUT.minZ}
                      width={CITY_LAYOUT.roadWidth}
                      height={CITY_LAYOUT.maxZ - CITY_LAYOUT.minZ}
                      fill="#3D4B60"
                    />
                    <line
                      x1={rx}
                      y1={CITY_LAYOUT.minZ}
                      x2={rx}
                      y2={CITY_LAYOUT.maxZ}
                      stroke="#FDE68A"
                      strokeOpacity={0.34}
                      strokeWidth={0.6}
                      strokeDasharray="4 4"
                    />
                  </g>
                ))}

                {/* Architectural 1:1 Building Footprints */}
                {CITY_MAP_BUILDINGS.map((b, idx) => (
                  <g key={`bldg-${idx}`}>
                    <rect
                      x={b.x - b.w / 2 + 1.1}
                      y={b.z - b.d / 2 + 1.1}
                      width={b.w}
                      height={b.d}
                      rx={1}
                      fill="#05080D"
                      fillOpacity={0.58}
                    />
                    <rect
                      x={b.x - b.w / 2}
                      y={b.z - b.d / 2}
                      width={b.w}
                      height={b.d}
                      rx={1}
                      fill={
                        b.kind === 'villa'
                          ? '#38485A'
                          : b.kind === 'market'
                            ? '#495264'
                            : '#2E4769'
                      }
                      fillOpacity={0.9}
                      stroke="#0A101A"
                      strokeWidth={0.85}
                    />
                  </g>
                ))}

                {/* Your Villa #14 Compound, Driveway, House & Backyard Patio */}
                <rect
                  x={-14}
                  y={14}
                  width={26}
                  height={40}
                  rx={1.5}
                  fill="#1C4B32"
                  fillOpacity={0.88}
                  stroke="#4ADE80"
                  strokeWidth={0.95}
                />
                <rect x={3.5} y={14} width={8.2} height={19} fill="#334155" />
                <rect x={-9.5} y={44} width={16.5} height={7} rx={1} fill="#3B4252" />
                <rect
                  x={-11}
                  y={33}
                  width={18}
                  height={10}
                  rx={1}
                  fill="#2563EB"
                  stroke="#BFDBFE"
                  strokeWidth={1.05}
                />
                <text x={-2} y={39.4} textAnchor="middle" fill="#EFF6FF" fontSize={4.0} fontWeight={800}>
                  VILLA 14
                </text>

                {/* Crisp District & Highway Typography */}
                <text x={0} y={-106.5} textAnchor="middle" fill="#FEF3C7" fillOpacity={0.82} fontSize={3.6} fontWeight={800} letterSpacing={0.6}>
                  NH-44 CYBER HUB HIGHWAY
                </text>
                <text x={0} y={-70.6} textAnchor="middle" fill="#E2E8F0" fillOpacity={0.76} fontSize={3.1} fontWeight={700} letterSpacing={0.5}>
                  OLD HERITAGE BOULEVARD
                </text>
                <text x={0} y={-30.6} textAnchor="middle" fill="#E2E8F0" fillOpacity={0.76} fontSize={3.1} fontWeight={700} letterSpacing={0.5}>
                  MIDTOWN BAZAAR AVENUE
                </text>
                <text x={-46} y={9.3} textAnchor="middle" fill="#E2E8F0" fillOpacity={0.76} fontSize={3.0} fontWeight={700} letterSpacing={0.4}>
                  RESIDENCY AVE
                </text>
                <text x={0} y={61.4} textAnchor="middle" fill="#E2E8F0" fillOpacity={0.76} fontSize={3.1} fontWeight={700} letterSpacing={0.5}>
                  SOUTH RING AVENUE
                </text>
                <text x={0} y={-44.2} textAnchor="middle" fill="#86EFAC" fontSize={3.6} fontWeight={800}>
                  CENTRAL PARK
                </text>
                <text x={-86} y={-64} textAnchor="middle" fill="#CBD5E1" fontSize={3.4} fontWeight={700}>
                  WEST BAZAAR
                </text>
                <text x={86} y={-64} textAnchor="middle" fill="#CBD5E1" fontSize={3.4} fontWeight={700}>
                  EAST MARKET
                </text>
                <text x={48} y={48} textAnchor="middle" fill="#86EFAC" fillOpacity={0.78} fontSize={3.4} fontWeight={700}>
                  GREEN PARK VILLAS
                </text>
                <text x={0} y={91} textAnchor="middle" fill="#86EFAC" fillOpacity={0.74} fontSize={3.3} fontWeight={700}>
                  SOUTH COLONY VILLAS
                </text>

                {/* Road-Snapped GPS Route Polyline */}
                {gpsPoints && (
                  <g>
                    <polyline
                      points={gpsPoints}
                      fill="none"
                      stroke="#090D14"
                      strokeWidth={4.2}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <polyline
                      points={gpsPoints}
                      fill="none"
                      stroke="#C084FC"
                      strokeWidth={2.4}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </g>
                )}

                {/* Parked SUV Marker */}
                <g transform={`translate(${telemetry.carX}, ${telemetry.carZ})`}>
                  <rect
                    x={-2.6}
                    y={-3.6}
                    width={5.2}
                    height={7.2}
                    rx={1.2}
                    fill="#38BDF8"
                    stroke="#0B0F17"
                    strokeWidth={0.95}
                  />
                </g>

                {/* Clickable Enlarged Numbered Vendor Pins (#1 to #11) */}
                {FOOD_OFFERS.map((offer, idx) => {
                  const isTarget = offer.id === activeOfferId;
                  const locked = offer.requiredLevel > playerLevel;
                  const done = completedOfferIds.includes(offer.id);
                  return (
                    <g
                      key={offer.id}
                      transform={`translate(${offer.worldX}, ${offer.worldZ})`}
                      onClick={() => onSelectWaypoint(offer)}
                      className="cursor-pointer"
                    >
                      <title>{`#${idx + 1} ${offer.outletName} (${offer.dishName})`}</title>
                      {isTarget && (
                        <circle
                          r={8.4}
                          fill="#A855F7"
                          fillOpacity={0.24}
                          stroke="#D8B4FE"
                          strokeWidth={1.35}
                        />
                      )}
                      <circle
                        r={isTarget ? 5.3 : 4.5}
                        fill={
                          isTarget
                            ? '#C084FC'
                            : done
                              ? '#10B981'
                              : locked
                                ? '#475569'
                                : '#F59E0B'
                        }
                        stroke="#090D15"
                        strokeWidth={1.15}
                      />
                      <text
                        x={0}
                        y={1.65}
                        textAnchor="middle"
                        fill={locked ? '#F8FAFC' : '#090D15'}
                        fontSize={idx >= 9 ? 4.0 : 4.5}
                        fontWeight={900}
                      >
                        {idx + 1}
                      </text>
                    </g>
                  );
                })}

                {/* Player Directional Arrow + Vision Cone */}
                <g transform={`translate(${telemetry.x}, ${telemetry.z}) rotate(${playerDeg})`}>
                  <polygon points="0,0 -11,-20 11,-20" fill="#FFFFFF" fillOpacity={0.22} />
                  <polygon
                    points="0,-5.8 3.9,4.4 0,2.1 -3.9,4.4"
                    fill="#FFFFFF"
                    stroke="#0B0F17"
                    strokeWidth={1.1}
                  />
                </g>
              </svg>

              {/* Corner Compass Badge */}
              <div className="pointer-events-none absolute top-2 left-2 rounded-md border border-amber-400/35 bg-[#0A0F18]/92 px-2 py-0.5 text-[10px] font-extrabold tracking-widest text-amber-300">
                N ↑
              </div>

              {/* Active GPS Banner Overlay */}
              {activeOffer && activeOfferNum !== null && (
                <div className="pointer-events-none absolute right-2 bottom-2 left-2 flex items-center justify-between gap-2 rounded-lg border border-purple-400/45 bg-[#0B101A]/92 px-2.5 py-1.5 text-[11px]">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-purple-400 font-mono text-[10px] font-black text-[#0B0F17]">
                      {activeOfferNum}
                    </span>
                    <span className="truncate font-bold text-[#F5F1E8]">
                      GPS: {activeOffer.outletName}
                    </span>
                  </div>
                  <span className="shrink-0 font-mono tabular-nums font-bold text-purple-300">
                    {activeDist}m
                  </span>
                </div>
              )}
            </div>

            {/* Map Legend Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-[#0F1522] px-3 py-2 text-[11px] text-[#C5BFB2]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-white" /> You
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Car className="h-3 w-3 text-sky-400" /> SUV
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Home className="h-3 w-3 text-blue-400" /> Villa 14
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-amber-400" /> Vendor #
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" /> Shot
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-purple-400" /> GPS Route
              </span>
            </div>
          </div>

          {/* Right Column: Numbered 1–11 Vendor Directory (Matches Map Pins 1:1) */}
          <div className="flex min-h-0 flex-col overflow-hidden rounded-xl border border-white/12 bg-[#121824]">
            <div className="flex items-center justify-between border-b border-white/10 px-3 py-2">
              <span className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
                Vendor Directory (#1–#{FOOD_OFFERS.length})
              </span>
              <span className="font-mono text-[11px] font-bold text-white/65">
                Your Lv.{playerLevel}
              </span>
            </div>

            <div className="min-h-0 flex-1 space-y-2 overflow-y-auto p-2.5">
              {FOOD_OFFERS.map((offer, idx) => {
                const vendorNum = idx + 1;
                const locked = offer.requiredLevel > playerLevel;
                const isTarget = offer.id === activeOfferId;
                const done = completedOfferIds.includes(offer.id);
                const dist = Math.round(
                  Math.hypot(offer.worldX - telemetry.x, offer.worldZ - telemetry.z)
                );

                return (
                  <div
                    key={offer.id}
                    className={`flex items-center justify-between gap-2 rounded-xl border p-2.5 transition-colors ${
                      isTarget
                        ? 'border-purple-400/70 bg-purple-500/15'
                        : locked
                          ? 'border-white/8 bg-[#0E131D] opacity-75'
                          : 'border-white/10 bg-[#181F2D] hover:border-amber-400/50'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span
                          className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full font-mono text-[10px] font-black ${
                            isTarget
                              ? 'bg-purple-400 text-[#0B0F17]'
                              : done
                                ? 'bg-emerald-400 text-[#0B0F17]'
                                : locked
                                  ? 'bg-slate-600 text-white'
                                  : 'bg-amber-400 text-[#0B0F17]'
                          }`}
                        >
                          {vendorNum}
                        </span>
                        <span className="truncate text-xs font-bold text-[#F5F1E8]">
                          {offer.outletName}
                        </span>
                        {done && (
                          <CheckCircle2
                            className="h-3.5 w-3.5 shrink-0 text-emerald-400"
                            aria-label="Shot completed"
                          />
                        )}
                      </div>
                      <p className="mt-0.5 truncate text-[11px] text-[#B9B3A7]">
                        {offer.dishName} · {offer.location}
                      </p>
                      <div className="mt-1 flex items-center gap-1.5 font-mono tabular-nums text-[10px] text-white/65">
                        <span className="text-amber-300 font-semibold">Lv.{offer.requiredLevel}</span>
                        <span className="text-white/25">·</span>
                        <span className="text-emerald-300 font-semibold">
                          {offer.payout > 0 ? `₹${offer.payout.toLocaleString('en-IN')}` : 'Free Promo'}
                        </span>
                        <span className="text-white/25">·</span>
                        <span className="inline-flex items-center gap-0.5">
                          <MapPin className="h-2.5 w-2.5 text-white/50" />
                          {dist}m
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onSelectWaypoint(offer)}
                      className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-bold cursor-pointer transition-colors ${
                        isTarget
                          ? 'bg-purple-400 text-[#0B0F17]'
                          : locked
                            ? 'border border-white/15 bg-[#191E2A] text-white/75 hover:border-amber-400/50'
                            : 'bg-amber-500 text-[#111318] hover:bg-amber-400'
                      }`}
                    >
                      {locked ? (
                        <>
                          <Lock className="h-3 w-3" />
                          <span>Pin</span>
                        </>
                      ) : (
                        <>
                          <Navigation className="h-3 w-3" />
                          <span>{isTarget ? 'GPS On' : 'Set GPS'}</span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
