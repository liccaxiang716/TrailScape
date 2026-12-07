import { useId } from "react";
import "./landscape-study.css";

type Props = { kind: "yosemite" | "joshua" };

function Pine({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <path d="M0-46-13-17h6l-12 18h38L7-17h6L0-46Z" fill="#81936a" />
      <path d="M0-45v49m0-29-8 12m8-3 10 14" stroke="#5d7352" strokeWidth="1" />
    </g>
  );
}

function Joshua({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <path
        d="M0 1-1-29m0 8-13-10-3-14m16 22 15-12 2-14m-17 20 4-19"
        stroke="#7a7960"
        strokeWidth="4.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {[
        [-17, -46],
        [16, -50],
        [3, -50],
      ].map(([xx, yy], i) => (
        <g key={i} transform={`translate(${xx} ${yy})`}>
          <path
            d="m0 0-12-8 8 2-2-11 6 9 6-11-2 13 11-5-9 10Z"
            fill="#8a9971"
          />
          <path
            d="m0-1-6-7m6 7 6-8m-6 7v-11"
            stroke="#617952"
            strokeWidth=".8"
          />
        </g>
      ))}
    </g>
  );
}

function Annotation({
  x,
  y,
  number,
  label,
}: {
  x: number;
  y: number;
  number: string;
  label: string;
}) {
  return (
    <g className="study-annotation">
      <path
        d={`M${x} 29V${y - 9}`}
        stroke="#acb39e"
        strokeWidth=".8"
        strokeDasharray="2 3"
      />
      <circle cx={x} cy={y} r="3" fill="var(--map-discovery)" />
      <text x={x + 8} y="19" fill="var(--map-discovery)" fontSize="13" letterSpacing="1">
        {number}
      </text>
      <text x={x + 27} y="19" fill="#425d38" fontSize="13" letterSpacing=".5">
        {label}
      </text>
    </g>
  );
}

export default function LandscapeStudy({ kind }: Props) {
  const id = useId().replace(/:/g, "");
  const desert = kind === "joshua";
  return (
    <section
      className={`landscape-study ${desert ? "landscape-study-desert" : ""}`}
      aria-label={
        desert
          ? "Joshua Tree landscape field study"
          : "Yosemite landscape field study"
      }
    >
      <svg
        className="landscape-study-drawing"
        viewBox="0 0 1000 185"
        role="img"
        aria-labelledby={`${id}-title ${id}-desc`}
      >
        <title id={`${id}-title`}>
          {desert
            ? "Desert boulders, a dry wash, and Joshua trees"
            : "Granite cliffs, a river corridor, and woodland"}
        </title>
        <desc id={`${id}-desc`}>
          Illustrated cross-section with three labeled features.
        </desc>
        <defs>
          <pattern
            id={`${id}-hatch`}
            width="9"
            height="8"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="m0 8 8-8"
              stroke="#b9b49c"
              strokeWidth=".45"
              opacity=".4"
            />
          </pattern>
          <pattern
            id={`${id}-gravel`}
            width="27"
            height="19"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="m4 7 3-2 4 3-2 3-5-4Zm15 7 2-4 4 3-6 1Z"
              fill="none"
              stroke="#b4aa91"
              strokeWidth=".55"
              opacity=".52"
            />
          </pattern>
        </defs>
        <path
          d="M22 153c44-1 60-15 94-11s60 19 102 13 65-5 114-1 77 19 116 18 88-18 132-14 81 13 121 7 90-14 132-8 76 9 145-3"
          stroke="#d3d8c7"
          strokeWidth=".8"
          fill="none"
        />
        {desert ? (
          <>
            <path
              d="M23 143c66-5 90-10 145-4s78 3 143-8 90-2 157 12 108-5 159-8 110 15 168 5 105-8 183 3v22c-79 2-130 0-193 6s-115-9-162-8-115 14-171 4-98-13-147-8-97 7-145 1-86-4-137 5v-22Z"
              fill="#e5dfc9"
            />
            <path
              d="M23 143c66-5 90-10 145-4s78 3 143-8 90-2 157 12 108-5 159-8 110 15 168 5 105-8 183 3"
              fill="none"
              stroke="#a9ad91"
              strokeWidth="1.2"
            />
            <path
              d="m68 139 11-31 22-19 24 7 9 28 28-4 18-42 31-17 32 15 12 39 24 6 17 18H68Z"
              fill="#c8bba1"
              stroke="#a69c84"
              strokeWidth="1"
            />
            <path
              d="m80 136 16-20 7-25m9 42 13-36m55 30 13-38 19-25m-10 61 20-45 17 34m-5-20 18 32m-101-4 11-13 10 11m44 16 15-12 18 16"
              fill="none"
              stroke="#eae3ce"
              strokeWidth="1.15"
            />
            <path
              d="M36 148c70-4 124-9 199-3s125-7 198-3 114 11 188 7 140 4 193 1 102-6 164 1M31 155c94-4 138 1 214-1s127-6 194 0 139 9 205 3 111 0 173 2 110-4 160-2"
              fill="none"
              stroke="#c0b799"
              strokeWidth=".7"
            />
            <path
              d="M410 137c13-5 32-4 47 1 20 6 42 14 57 14 24 0 54-11 77-14"
              fill="none"
              stroke="#d8caab"
              strokeWidth="10"
            />
            <path
              d="M410 137c13-5 32-4 47 1 20 6 42 14 57 14 24 0 54-11 77-14"
              fill="none"
              stroke="#aa9e7e"
              strokeWidth=".65"
              strokeDasharray="3 4"
            />
            <Joshua x={743} y={138} scale={1.22} />
            <Joshua x={847} y={138} scale={0.78} />
            <Joshua x={655} y={137} scale={0.58} />
            {[319, 372, 615, 923].map((x, i) => (
              <g key={x} transform={`translate(${x} ${i % 2 ? 142 : 136})`}>
                <path
                  d="M-10 0q2-14 8-10Q2-23 6-8 14-11 14 1"
                  fill="#adb28b"
                  stroke="#99a17c"
                  strokeWidth=".7"
                />
                <path d="M-7 2H12" stroke="#9ca47e" strokeWidth=".6" />
              </g>
            ))}
            <path
              d="M23 148c66-5 90-10 145-4s78 3 143-8 90-2 157 12 108-5 159-8 110 15 168 5 105-8 183 3v15H23Z"
              fill={`url(#${id}-gravel)`}
            />
            <Annotation x={196} y={76} number="01" label="GRANITE BOULDERS" />
            <Annotation x={492} y={148} number="02" label="DESERT WASH" />
            <Annotation x={744} y={85} number="03" label="JOSHUA TREES" />
          </>
        ) : (
          <>
            <path
              d="M23 149 88 143 124 115 141 59 169 42 206 52 230 91 257 113 304 136 366 144 422 151 477 152 526 147 585 143 643 129 687 122 735 132 787 119 844 132 913 138 978 144v23H23Z"
              fill="#e2e1d1"
              stroke="#aeb49f"
              strokeWidth=".9"
            />
            <path
              d="m115 128 24-29 5-40 25-17 37 10 24 39 27 22 47 23-47-3-27-14-19-31-20-12-19 7-15 41-42 4Z"
              fill="#bdc3b0"
            />
            <path
              d="m145 65 19-15 3 27-15 39m27-65 8 35 19 26m-28-34-8 22m30-40 5 28 18 27m-81-18-14 29m80-21 11 17 22 11"
              fill="none"
              stroke="#e9ebdf"
              strokeWidth="1.1"
            />
            <path
              d="M23 155c80-7 91-13 153-11s81-2 145 7 105 11 175 7 112-3 166-14 101-3 149-6 108 12 167 12v14c-84-1-108-6-167-2s-101-8-149 1-98 7-166 7-113-1-175-5-99-8-145-6-96 2-153 7v-11Z"
              fill={`url(#${id}-hatch)`}
            />
            <path
              d="M285 141c69-4 105 10 145 13s83 0 113-5 65-11 99-11"
              stroke="#b7c9bc"
              strokeWidth="7"
              fill="none"
            />
            <path
              d="M285 141c69-4 105 10 145 13s83 0 113-5 65-11 99-11"
              stroke="#85a59c"
              strokeWidth="1"
              fill="none"
            />
            <path
              d="M620 134c41-19 72-14 119-11s69-3 105 8 81 9 134 13"
              fill="none"
              stroke="#7e936b"
              strokeWidth="1"
            />
            {[650, 678, 705, 742, 776, 812, 852, 886, 920].map((x, i) => (
              <Pine
                key={x}
                x={x}
                y={i % 3 === 0 ? 131 : i % 3 === 1 ? 129 : 135}
                scale={0.5 + (i % 4) * 0.13}
              />
            ))}
            <Pine x={341} y={144} scale={0.45} />
            <Pine x={369} y={146} scale={0.32} />
            <path
              d="M33 161c71-6 116-6 175-2s82 1 128 4 100 9 158 5 118-1 162-6 102 2 158 0 95-2 164-1"
              stroke="#bdc6ac"
              strokeWidth=".6"
              fill="none"
            />
            <Annotation x={173} y={69} number="01" label="GRANITE" />
            <Annotation x={481} y={152} number="02" label="RIVER CORRIDOR" />
            <Annotation x={776} y={99} number="03" label="WOODLAND" />
          </>
        )}
        <path
          d="M18 178h10m-5-5v10m948-5h10m-5-5v10"
          stroke="var(--map-trail)"
          strokeWidth=".75"
        />
      </svg>
      <div className="landscape-study-key" aria-hidden="true">
        {(desert
          ? ["Granite boulders", "Desert wash", "Joshua trees"]
          : ["Granite", "River corridor", "Woodland"]
        ).map((label, i) => (
          <span key={label}>
            <b>0{i + 1}</b>
            {label}
          </span>
        ))}
      </div>
    </section>
  );
}
