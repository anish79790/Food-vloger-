import { Map as MapIcon } from 'lucide-react';
import { FOOD_OFFERS } from '../data/gameData';
import {
  CITY_LAYOUT,
  CITY_MAP_BUILDINGS,
  computeRoadRoute,
  MapTelemetry,
} from '../three/FoodWorldEngine';
import { FoodOffer } from '../types/game';
import cityMapArtUrl from '../assets/images/indian_city_map_artwork_1796502138163.jpg';

interface MiniMapProps {
  telemetry: MapTelemetry;
  playerLevel: number;
  activeOffer: FoodOffer | null;
  onOpenFullMap: () => void;
}

const RADAR_RADIUS = 56;

export function MiniMap({
  telemetry,
  playerLevel,
  activeOffer,
  onOpenFullMap,
}: MiniMapProps) {
  const vx = telemetry.x - RADAR_RADIUS;
  const vz = telemetry.z - RADAR_RADIUS;
  const size = RADAR_RADIUS * 2;
  const playerDeg = (-telemetry.heading * 180) / Math.PI;

  const targetDist = activeOffer
    ? Math.round(
        Math.hypot(activeOffer.worldX - telemetry.x, activeOffer.worldZ - telemetry.z)
      )
    : null;

  const gpsPoints = activeOffer
    ? computeRoadRoute(telemetry.x, telemetry.z, activeOffer.worldX, activeOffer.worldZ)
        .map(([px, pz]) => `${px.toFixed(1)},${pz.toFixed(1)}`)
        .join(' ')
    : null;

  return (
    <button
      type="button"
      onClick={onOpenFullMap}
      title="Open Full City GPS Map (M)"
      aria-label="Open Full City GPS Map"
      className="fixed top-2.5 left-2.5 z-20 flex w-[112px] flex-col overflow-hidden rounded-xl border border-amber-400/35 bg-[#0A0F18]/94 text-left shadow-2xl transition-colors hover:border-amber-400/80 cursor-pointer select-none"
    >
      {/* Satellite-Illustrated Tactical Radar Viewport */}
      <div className="relative h-[88px] w-full overflow-hidden bg-[#0D141F]">
        <svg
          viewBox={`${vx} ${vz} ${size} ${size}`}
          className="h-full w-full block"
          aria-hidden="true"
        >
          {/* Base Topographic Terrain + Illustrated Satellite Map Backdrop */}
          <rect
            x={CITY_LAYOUT.minX - 60}
            y={CITY_LAYOUT.minZ - 60}
            width={CITY_LAYOUT.maxX - CITY_LAYOUT.minX + 120}
            height={CITY_LAYOUT.maxZ - CITY_LAYOUT.minZ + 120}
            fill="#121A26"
          />
          <image
            href={cityMapArtUrl}
            x={-114}
            y={-136}
            width={228}
            height={240}
            preserveAspectRatio="xMidYMid slice"
            opacity={0.44}
          />

          {/* Subtle Residential Green Zone (South Villa Colony) */}
          <rect x={-104} y={14} width={208} height={82} fill="#162B22" fillOpacity={0.35} />

          {/* Central City Park + Paths + Circular Fountain */}
          <rect
            x={CITY_LAYOUT.parkRect.minX}
            y={CITY_LAYOUT.parkRect.minZ}
            width={CITY_LAYOUT.parkRect.maxX - CITY_LAYOUT.parkRect.minX}
            height={CITY_LAYOUT.parkRect.maxZ - CITY_LAYOUT.parkRect.minZ}
            rx={2.5}
            fill="#194A2E"
            fillOpacity={0.86}
            stroke="#34D399"
            strokeOpacity={0.55}
            strokeWidth={0.9}
          />
          <line x1={-15} y1={-52} x2={15} y2={-52} stroke="#475569" strokeWidth={1.5} />
          <line x1={0} y1={-63} x2={0} y2={-41} stroke="#475569" strokeWidth={1.5} />
          <circle cx={0} cy={-52} r={3.5} fill="#38BDF8" stroke="#CBD5E1" strokeWidth={0.75} />

          {/* Double-Cased Multi-Lane Road Network */}
          {CITY_LAYOUT.ewRoadsZ.map((rz) => (
            <rect
              key={`ew-case-${rz}`}
              x={CITY_LAYOUT.minX}
              y={rz - CITY_LAYOUT.roadWidth / 2 - 1.1}
              width={CITY_LAYOUT.maxX - CITY_LAYOUT.minX}
              height={CITY_LAYOUT.roadWidth + 2.2}
              fill="#070B12"
            />
          ))}
          {CITY_LAYOUT.nsRoadsX.map((rx) => (
            <rect
              key={`ns-case-${rx}`}
              x={rx - CITY_LAYOUT.roadWidth / 2 - 1.1}
              y={CITY_LAYOUT.minZ}
              width={CITY_LAYOUT.roadWidth + 2.2}
              height={CITY_LAYOUT.maxZ - CITY_LAYOUT.minZ}
              fill="#070B12"
            />
          ))}

          {/* Road Asphalt Fill + Lane Dividers */}
          {CITY_LAYOUT.ewRoadsZ.map((rz) => (
            <g key={`ew-fill-${rz}`}>
              <rect
                x={CITY_LAYOUT.minX}
                y={rz - CITY_LAYOUT.roadWidth / 2}
                width={CITY_LAYOUT.maxX - CITY_LAYOUT.minX}
                height={CITY_LAYOUT.roadWidth}
                fill="#445266"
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
            <g key={`ns-fill-${rx}`}>
              <rect
                x={rx - CITY_LAYOUT.roadWidth / 2}
                y={CITY_LAYOUT.minZ}
                width={CITY_LAYOUT.roadWidth}
                height={CITY_LAYOUT.maxZ - CITY_LAYOUT.minZ}
                fill="#445266"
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

          {/* Real 1:1 Architectural Building Footprints */}
          {CITY_MAP_BUILDINGS.map((b, i) => (
            <rect
              key={`mb-${i}`}
              x={b.x - b.w / 2}
              y={b.z - b.d / 2}
              width={b.w}
              height={b.d}
              rx={1}
              fill={
                b.kind === 'villa'
                  ? '#364556'
                  : b.kind === 'market'
                    ? '#444E5E'
                    : '#2C425E'
              }
              fillOpacity={0.86}
              stroke="#080D15"
              strokeWidth={0.95}
            />
          ))}

          {/* Villa #14 Compound, Driveway, Backyard & House */}
          <rect
            x={-14}
            y={14}
            width={26}
            height={40}
            rx={1.5}
            fill="#1D4A31"
            fillOpacity={0.85}
            stroke="#4ADE80"
            strokeWidth={0.9}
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
            strokeWidth={0.95}
          />

          {/* Road-Snapped GPS Route Polyline */}
          {gpsPoints && (
            <g>
              <polyline
                points={gpsPoints}
                fill="none"
                stroke="#0B0F17"
                strokeWidth={4.4}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <polyline
                points={gpsPoints}
                fill="none"
                stroke="#C084FC"
                strokeWidth={2.6}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
          )}

          {/* Parked SUV Marker (when on foot) */}
          {!telemetry.isDriving && (
            <rect
              x={telemetry.carX - 2.3}
              y={telemetry.carZ - 3.3}
              width={4.6}
              height={6.6}
              rx={1.2}
              fill="#38BDF8"
              stroke="#0B0F17"
              strokeWidth={0.95}
            />
          )}

          {/* Crisp Numbered Vendor Badges (1–11 matching Full City Map!) */}
          {FOOD_OFFERS.map((offer, idx) => {
            const isTarget = activeOffer?.id === offer.id;
            const locked = offer.requiredLevel > playerLevel;
            return (
              <g key={offer.id} transform={`translate(${offer.worldX}, ${offer.worldZ})`}>
                {isTarget && (
                  <circle
                    r={6.4}
                    fill="#A855F7"
                    fillOpacity={0.25}
                    stroke="#D8B4FE"
                    strokeWidth={1.1}
                  />
                )}
                <circle
                  r={isTarget ? 4.5 : 3.7}
                  fill={isTarget ? '#C084FC' : locked ? '#475569' : '#F59E0B'}
                  stroke="#090D15"
                  strokeWidth={1.0}
                />
                <text
                  x={0}
                  y={1.45}
                  textAnchor="middle"
                  fill={locked ? '#F8FAFC' : '#090D15'}
                  fontSize={idx >= 9 ? 3.5 : 4.0}
                  fontWeight={900}
                >
                  {idx + 1}
                </text>
              </g>
            );
          })}

          {/* Player Directional Arrow + Translucent Vision Cone */}
          <g transform={`translate(${telemetry.x}, ${telemetry.z}) rotate(${playerDeg})`}>
            <polygon
              points="0,0 -13,-24 13,-24"
              fill={telemetry.isDriving ? '#38BDF8' : '#FBBF24'}
              fillOpacity={0.24}
            />
            <polygon
              points="0,-6.2 4.2,4.8 0,2.2 -4.2,4.8"
              fill={telemetry.isDriving ? '#38BDF8' : '#FBBF24'}
              stroke="#0B0F17"
              strokeWidth={1.2}
              strokeLinejoin="round"
            />
          </g>
        </svg>

        <span className="pointer-events-none absolute top-1 left-1 rounded bg-[#080C12]/90 px-1 text-[8px] font-extrabold tracking-wider text-amber-300 border border-amber-400/30">
          N
        </span>

        {telemetry.isDriving ? (
          <span className="pointer-events-none absolute top-1 right-1 rounded bg-sky-400/95 px-1 py-0.5 font-mono tabular-nums text-[8px] font-extrabold text-[#0B0F17]">
            {telemetry.speedKmh}
          </span>
        ) : targetDist !== null ? (
          <span className="pointer-events-none absolute top-1 right-1 rounded bg-purple-500/95 px-1 py-0.5 font-mono tabular-nums text-[8px] font-extrabold text-white">
            {targetDist}m
          </span>
        ) : null}
      </div>

      {/* Slim Bottom District Strip */}
      <div className="flex items-center justify-between gap-1 border-t border-amber-400/20 bg-[#0D121D] px-1.5 py-0.5">
        <span className="truncate text-[9px] font-bold text-[#F1ECE2]">
          {telemetry.district}
        </span>
        <MapIcon className="h-2.5 w-2.5 shrink-0 text-amber-400" />
      </div>
    </button>
  );
}
