function Pine({ x, y, size, color }: { x: number; y: number; size: number; color: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`} fill={color}>
      <path d="M-.9 1v-5l-5 .8 3.1-4.7-2 .4 2.8-4.4-1.6.4L0-19l2.4 6.8-1.3-.5 2.8 4.8-1.9-.5L5.4-3l-4.5-.9V1z" />
    </g>
  );
}

function Valley() {
  return (
    <>
      <path fill="#e7efec" d="M0 0h300v112H0z" />
      <circle cx="104" cy="26" r="12" fill="#f6f7e8" />
      <path fill="#cbd9d6" d="M0 58 26 45l16 2 24-19 9-2 12 9 8-5 20 11 14-4 11 2 26-19 10 3 15-8 18 13 8-2 24 15 22-12 17 2 30 13v39H0z" />
      <path fill="#c0bdab" d="M0 25c10-2 16-10 24-10 13 0 13 18 22 27 7 6 13 10 19 18L88 76H0z" />
      <path fill="#848f87" d="M0 25c8-2 15-8 24-10l-6 14 2 14 12 12 7 13 27 7H0z" />
      <path fill="#a4aaa0" d="m111 70 13-21 13-13 8-5 13-4 5-8 10-2 9 5 7-8 14-6 17 1c12 1 18 9 22 17l11 19 17 9 24 18 6 1v11H111z" />
      <path fill="#e1d8bf" d="M163 19c6-4 11-3 19 3 7-7 11-11 21-14 7-2 15-1 20 1l-11 3-9 7-6 11-8 5-4 11-10 7-12 16-17 5 9-21 10-14 3-10z" />
      <path fill="#c7c4ad" d="m223 9-6 9-9 7-6 12-8 7-5 12-14 11 5-13 9-9 4-11 7-6 5-11 11-7z" />
      <path fill="#758780" d="m234 18 8 8 11 19 17 9 24 18-33-10-15-12-9-13z" />
      <g fill="none" strokeLinecap="round" strokeWidth=".8">
        <path stroke="#faf2d9" d="m22 28 5 13 7 7m-4-8 5 6m131-17-4 12-6 7m56-31-9 8-3 7m-40 20-6 9" />
        <path stroke="#78877d" d="m216 24-6 8-2 6m13-20-3 6m-39 18-3 8-5 5m-43-2-4 7" />
      </g>
      <path fill="#71917a" d="m0 68 19-4 18 3 10-5 12 3 13-4 24 8 20-5 14 2 12-3 16 4 22-3 22 2 23-7 12 2 22-9 16 5 23-3 21 2v36H0z" />
      <path fill="#638b91" d="m147.5 33 5.8-1.8-1.6 6.5c-1 7.1 1.7 11.4-1.6 17.5l-1.9 5.2-4.3-.2 2.4-9.4c1.5-5.5.5-10.5 1.2-17.8z" />
      <path fill="#fff8e2" d="m148 33 4-1-1.8 6c-.6 5.1.8 9.8-1.2 15.5l-1.4 5.2-3.2 1.4 2.5-10c1.3-5.7.1-10.4 1.1-17.1zM144 61l4-1.1-2 4c-.8 2.3-1 5.2-3.4 7.7l-4.2.2c3.2-4.2 4.8-7.5 5.6-10.8z" />
      <path fill="#9db28a" d="M0 77c36-2 59-6 92-2 38 3 62-6 90-1 38 6 70-12 118-9v47H0z" />
      <path fill="#78a5a5" d="M142 71c8 4 34 4 32 7-2 4-60 6-64 12-3 4 47 3 74 7 19 2 30 8 30 15h-38c2-5-1-8-20-10-20-3-76-4-77-11-1-8 62-8 78-13 7-1-15-3-18-6z" />
      <path fill="none" stroke="#e3ecd8" strokeWidth="1" strokeLinecap="round" d="M158 78c-8 3-22 3-31 5m-35 9c6 2 17 3 26 3m36 4 13 2m6 1 7 2" />
      <path fill="#50705f" d="M0 79c31 4 48 10 77 23l36 10H0zm300-14c-24 10-41 17-64 20-16 3-22 6-32 14 33-5 61 0 96 6z" />
      <g>
        <Pine x={31} y={76} size={.61} color="#54715e" />
        <Pine x={56} y={76} size={.48} color="#54715e" />
        <Pine x={92} y={75} size={.45} color="#54715e" />
        <Pine x={232} y={74} size={.54} color="#54715e" />
        <Pine x={270} y={77} size={.82} color="#496858" />
        <Pine x={8} y={92} size={1.7} color="#294c46" />
        <Pine x={20} y={96} size={1.1} color="#375e51" />
        <Pine x={45} y={102} size={.85} color="#345a50" />
        <Pine x={282} y={97} size={1.33} color="#375e51" />
        <Pine x={297} y={102} size={1.68} color="#294c46" />
      </g>
      <path fill="#31574e" d="M0 91c22 3 53 10 76 21H0zm300 2v19h-69c28-5 47-16 69-19z" />
    </>
  );
}

function YuccaCrown({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <path fill="#365a50" d="m0 2-6 3 2-4-8 1 6-3-7-2 8-.5-6-5 8 3-2-7 4 6 2-8 1 7 6-6-3 7 8-3-5 5 8-.4-7 3 5 2-9-.3z" />
      <path d="m-5-5 5 5m1-7L0 0m6-4L1 0" fill="none" stroke="#a8a16b" strokeWidth=".9" strokeLinecap="round" />
    </g>
  );
}

function Desert() {
  return (
    <>
      <path fill="#e8eeee" d="M0 0h300v112H0z" />
      <circle cx="211" cy="28" r="15" fill="#faf8e8" />
      <path fill="#b5b7bc" d="m0 61 21-10 14-3 8 1 14-7 10 2 10-7 21 9 9-3 20 8 16-4 18-11 10 3 9-2 21 9 13-6 15 5 19-11 10 3 13-5 29 12v30H0z" />
      <path fill="#969ca6" d="m55 44 11-2 11-5 21 9 9-3 20 8-30-2-12-5-10-2-5 4zm108-7 8 2 9-2 20 9-14-1-12-5-7 1zm82-2 13 2 13-5 29 12-25-7-11 2-10-1z" />
      <path fill="#cbc8b9" d="M0 58c42 0 73-7 118-3 42 5 98-7 131-4 17 1 33-1 51-5v66H0z" />
      <path fill="#ded8c8" d="M0 68c49-6 71 1 119-2 51-3 99-6 181-1v47H0z" />
      <path d="M172 64c20-3 43-3 56-2m-89 4 17-1m86-8 21-1" fill="none" stroke="#b0ab9d" strokeWidth="1" strokeLinecap="round" />
      <path fill="#a79e93" d="M9 76c3-9 10-15 18-16 3-8 12-15 19-15 5 0 9 2 11 7 8 1 10 7 10 11 9 2 14 7 14 11z" />
      <path fill="#d4c8b6" d="M19 72c2-5 5-10 10-11 5-9 9-14 16-14 3 0 7 2 9 6l-6 6-5 7-6-3-7 2-5 7zm38-18c5 1 8 4 9 9l-12 3-6-3 4-6z" />
      <path fill="#988d85" d="M173 84c1-8 5-12 12-13 0-8 5-15 13-16 3-8 10-12 17-12 9-1 17 4 21 12 6 0 12 4 14 11 6-2 11-1 15 2 4 2 7 6 7 10 6 1 10 3 12 7z" />
      <path fill="#ccbeac" d="M187 70c0-5 4-13 12-14l8-1-5 8-8 8zm13-17c2-4 8-9 15-9 7-1 15 3 19 10l-13 3-9 9-8-1 4-9zm20 7 14-4c7 1 12 5 14 11l-11 4-13-3-10 2zm24 13 8-5c7-2 14 1 17 8l-6 2-12-2z" />
      <path fill="#726e6b" d="m173 85 10-5 11 1 7-5 13 1 12-6 12 2-7 3-12 1-8 6 18-2 12-3 13 1 22 5z" />
      <path fill="#b8af9f" d="M0 91c25-6 56-12 83-10 24 1 48 6 69 6 26 1 48-2 67-1 24 0 46 3 81 6v20H0z" />
      <path fill="#e7dfcc" d="M125 77c6 1 22 1 22 3-1 3-24 3-26 5-3 4 63 3 72 13 3 4-1 9-12 14h-44c9-5 25-8 23-12-1-6-57-7-58-14-1-5 34-6 38-6l-16-2z" />
      <path fill="#a29787" d="M0 104c37-4 65-13 99-11-12 3-22 5-30 9-10 3-14 6-23 10H0zm300-9c-28-4-51-3-74 3 26-2 47 5 74 7z" />
      <path fill="#8b877a" d="M72 102c7-6 22-9 33-8l19-1-25 5-9 6z" />
      <path fill="#705c47" d="m73 101 4-23-2-17-10-8-4-14 5-1 5 11 6 4 3-9 1-16 6 1-.1 18 4 14 7-4 3-12 5 1-3 16-13 9 1 15 3 13z" />
      <path fill="#9a7951" d="m80 95 2-20-3-13 3-13 2-15-.8 18 2 11 1 12-3 21z" />
      <path d="m80 86 4-3m-4-4 4-3m-5-7 3-2m-12-18 3-1" fill="none" stroke="#baa176" strokeWidth="1" strokeLinecap="round" />
      <YuccaCrown x={63} y={39} scale={.87} />
      <YuccaCrown x={84} y={29} scale={1.08} />
      <YuccaCrown x={104} y={46} scale={.85} />
      <path fill="#6a7054" d="m267 93 2-11-1-8-5-3-2-6 2-1 2 5 4 2 1-11h2v13l2 5 4-3 1-6h2l-1 8-6 5 1 12z" />
      <YuccaCrown x={261} y={64} scale={.36} />
      <YuccaCrown x={271} y={60} scale={.44} />
      <YuccaCrown x={280} y={69} scale={.33} />
      <g fill="#6c7555">
        <path d="m15 103-5-5 6 3-3-8 5 7 1-7 1 7 4-4-3 7zm210-8-3-5 4 4-.1-6 2 5 3-3-2.2 5z" />
        <path d="m35 88-3-3 3 1-1-4 3 4 1-3 .5 4 2-2-1.5 3z" />
      </g>
    </>
  );
}

export default function PocketLandscape({ desert }: { desert: boolean }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" className="paper-landscape" viewBox="0 0 300 112" width="300" height="112" aria-hidden="true" focusable="false">
      {desert ? <Desert /> : <Valley />}
    </svg>
  );
}
