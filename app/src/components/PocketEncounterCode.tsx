import { memo, useMemo } from "react";
import qrcode from "qrcode-generator";

/** The four blank modules on each side are part of the printable symbol. */
const quietZone = 4;

export default memo(function PocketEncounterCode({ href, label }: { href: string; label: string }) {
  const { size, path } = useMemo(() => {
    const code = qrcode(0, "M");
    code.addData(href);
    code.make();
    const count = code.getModuleCount();
    const runs: string[] = [];
    for (let y = 0; y < count; y++) {
      let start = 0;
      while (start < count) {
        if (!code.isDark(y, start)) { start++; continue; }
        let end = start + 1;
        while (end < count && code.isDark(y, end)) end++;
        const length = end - start;
        runs.push(`M${start + quietZone} ${y + quietZone}h${length}v1h-${length}z`);
        start = end;
      }
    }
    return { size: count + 2 * quietZone, path: runs.join("") };
  }, [href]);
  return <a className="paper-encounter-code" href={href} aria-label={label} title={label}>
    <svg viewBox={`0 0 ${size} ${size}`} aria-hidden="true" focusable="false" shapeRendering="crispEdges">
      <rect width={size} height={size} fill="#fff" />
      <path d={path} fill="#101820" />
    </svg>
  </a>;
});
