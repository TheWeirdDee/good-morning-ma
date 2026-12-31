const petals = (count: number, spread: number, rx: number, ry: number, turn: number, fill: string) =>
  Array.from({ length: count }, (_, i) => (
    <ellipse key={`${fill}${i}`} cx="0" cy={-spread} rx={rx} ry={ry} fill={fill} stroke="#76001C" strokeWidth="1" transform={`rotate(${(i * 360) / count + turn})`} />
  ));

function Bloom() {
  return (
    <>
      <g className="petal-outer">{petals(6, 19, 15, 17, 0, "#D81B60")}</g>
      <g className="petal-middle">{petals(5, 12, 12, 13, 30, "#F0386B")}</g>
      <g className="petal-inner">{petals(4, 6, 8, 9, 10, "#FF6F91")}</g>
      <path d="M-5 1c0-7 10-7 10 0s-7 6-7 1 4-3 4 0" fill="none" stroke="#76001C" strokeWidth="1.6" strokeLinecap="round" />
    </>
  );
}

const Leaf = ({ at }: { at: string }) => <path d="M0 0c8-14 26-14 34-4-8 12-24 14-34 4z" fill="#2E7D32" stroke="#0B3D1A" transform={at} />;

/** A bud that opens. Used wherever something is loading. */
export const OpeningRose = ({ size = 120 }: { size?: number }) => (
  <svg className="opening-rose" width={size} height={size} viewBox="-50 -50 100 100" aria-hidden="true">
    <Leaf at="translate(8 26) rotate(20)" /><Leaf at="translate(-8 26) rotate(150)" /><Bloom />
  </svg>
);

/** The same rose on a bad day. */
export const WiltedRose = ({ size = 110 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 110 110" aria-hidden="true">
    <path d="M40 106C44 70 50 44 74 40" fill="none" stroke="#5C6B3A" strokeWidth="5" strokeLinecap="round" />
    <path d="M44 78c-14-8-26 0-28 10 12 4 22 0 28-10z" fill="#8A8F4C" stroke="#4E5427" />
    <g transform="translate(80 56) rotate(140) scale(.62)" style={{ filter: "saturate(.45) brightness(.8)" }}><Bloom /></g>
    <ellipse cx="62" cy="100" rx="7" ry="4" fill="#9C4A5E" /><ellipse cx="86" cy="104" rx="6" ry="3.5" fill="#9C4A5E" />
  </svg>
);

export function Garland() {
  return (
    <div className="garland" aria-hidden="true">
      <svg width="100%" height="48">
        <defs>
          <pattern id="garland" width="96" height="48" patternUnits="userSpaceOnUse">
            <path d="M0 24Q24 40 48 24T96 24" fill="none" stroke="#2E7D32" strokeWidth="4" />
            <g transform="translate(24 28) scale(.34)"><Leaf at="translate(10 10) rotate(10)" /><Leaf at="translate(-10 10) rotate(165)" /><Bloom /></g>
            <g transform="translate(72 20) scale(.42)"><Leaf at="translate(10 10) rotate(10)" /><Leaf at="translate(-10 10) rotate(165)" /><Bloom /></g>
          </pattern>
        </defs>
        <rect width="100%" height="48" fill="url(#garland)" />
      </svg>
    </div>
  );
}
