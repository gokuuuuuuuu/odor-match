import React, { useState, useEffect, useRef, useCallback } from "react";

const FONTS =
  "https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,300;0,9..40,400;0,9..40,500;0,9..40,600;0,9..40,700&family=DM+Mono:wght@300;400;500&display=swap";

function validateSmiles(s) {
  const v = s.trim();
  if (!v)
    return { ok: false, msg: "Please enter a SMILES string or upload a file." };
  if (v.length > 500)
    return { ok: false, msg: `Too long (${v.length}/500 chars).` };
  if (!/[BCNOPSFIbcnops]/.test(v))
    return { ok: false, msg: "No valid atoms detected." };
  const opens = (v.match(/\(/g) || []).length,
    closes = (v.match(/\)/g) || []).length;
  if (opens !== closes) return { ok: false, msg: `Mismatched parentheses.` };
  return { ok: true, msg: "" };
}

/* ── DATA ─────────────────────────────────────────────────────────── */
const TARGET_COMPOUND = {
  cid: "1049",
  name: "Linalool",
  formula: "C₁₀H₁₈O",
  smiles: "OC(CCC=C(C)C)(C=C)C",
  conformers: [
    {
      id: "conf-1",
      label: "Conformer 1",
      pos: { x: 50, y: 37, z: 53 },
      sensoryCat: "Sensory",
      olfactoryCat: "Floral",
      descriptors: ["lavender", "sweet", "citrus", "bergamot", "woody"],
      verified: "human",
    },
    {
      id: "conf-2",
      label: "Conformer 2",
      pos: { x: 48, y: 40, z: 49 },
      sensoryCat: "Sensory",
      olfactoryCat: "Herbal",
      descriptors: ["fresh", "green", "herbal", "cool"],
      verified: "ai",
    },
    {
      id: "conf-3",
      label: "Conformer 3",
      pos: { x: 52, y: 34, z: 56 },
      sensoryCat: "Sensory",
      olfactoryCat: "Citrus",
      descriptors: ["citrus", "lemon", "bright", "zesty"],
      verified: "ai",
    },
  ],
};

const COMPOUNDS = [
  {
    id: 1,
    cid: "8842",
    name: "Geraniol",
    formula: "C₁₀H₁₈O",
    smiles: "CC(=CCC=C(C)CO)C",
    similarity: 94,
    sensoryCat: "Sensory",
    olfactoryCat: "Floral",
    descriptors: ["rose", "waxy", "green", "fruity", "lemon"],
    verified: "human",
    gb2760: true,
    gb2760_no: "02.029",
    pos: { x: 55, y: 34, z: 47 },
  },
  {
    id: 2,
    cid: "22311",
    name: "Limonene",
    formula: "C₁₀H₁₆",
    smiles: "CC1=CCC(CC1)C(=C)C",
    similarity: 89,
    sensoryCat: "Sensory",
    olfactoryCat: "Citrus",
    descriptors: ["orange", "fresh", "zesty", "lemon", "clean"],
    verified: "ai",
    gb2760: true,
    gb2760_no: "02.034",
    pos: { x: 36, y: 50, z: 57 },
  },
  {
    id: 3,
    cid: "440917",
    name: "beta-Caryophyllene",
    formula: "C₁₅H₂₄",
    smiles: "CC1=CCCC(=C)C2CC(=C)CCC12",
    similarity: 82,
    sensoryCat: "Sensory",
    olfactoryCat: "Woody",
    descriptors: ["spicy", "earthy", "herbal", "clove", "pepper"],
    verified: "ai",
    gb2760: false,
    gb2760_no: null,
    pos: { x: 52, y: 55, z: 43 },
  },
  {
    id: 4,
    cid: "6549",
    name: "Terpineol",
    formula: "C₁₀H₁₈O",
    smiles: "CC1(CCC(CC1)C(C)(C)O)O",
    similarity: 76,
    sensoryCat: "Sensory",
    olfactoryCat: "Herbal",
    descriptors: ["pine", "medicinal", "lilac", "fresh", "cool"],
    verified: null,
    gb2760: true,
    gb2760_no: "02.105",
    pos: { x: 33, y: 39, z: 54 },
  },
  {
    id: 5,
    cid: "637566",
    name: "Eugenol",
    formula: "C₁₀H₁₂O₂",
    smiles: "C=CCc1ccc(O)c(OC)c1",
    similarity: 65,
    sensoryCat: "Sensory",
    olfactoryCat: "Spicy",
    descriptors: ["clove", "warm", "vanilla", "woody", "sweet"],
    verified: "human",
    gb2760: true,
    gb2760_no: "02.053",
    pos: { x: 58, y: 52, z: 40 },
  },
  {
    id: 6,
    cid: "5765",
    name: "Nerol",
    formula: "C₁₀H₁₈O",
    smiles: "CC(=CCC=C(C)CO)C",
    similarity: 58,
    sensoryCat: "Sensory",
    olfactoryCat: "Floral",
    descriptors: ["citrus", "sweet", "rose", "magnolia"],
    verified: "human",
    gb2760: false,
    gb2760_no: null,
    pos: { x: 44, y: 42, z: 50 },
  },
];

const HISTORY = [
  "CC(C)Cc1ccc(cc1)C(C)C(=O)O",
  "CC(=O)OC1=CC=CC=C1C(=O)O",
  "CC1=CC=C(C=C1)C2=CC(=C)C",
];

/* ── ODOR TREE  (10 primaries) ────────────────────────────────────── */
const ODOR_TREE = [
  {
    id: "floral",
    label: "Floral",
    color: "#4B769B",
    children: [
      {
        id: "sweet-flower",
        label: "Sweet Flower",
        color: "#6A9EC5",
        children: [
          { id: "rose", label: "rose", color: "#7AAFD0" },
          { id: "jasmine", label: "jasmine", color: "#89BFDB" },
          { id: "lavender", label: "lavender", color: "#99CFE6" },
        ],
      },
      {
        id: "green-flower",
        label: "Green Flower",
        color: "#78A8B8",
        children: [
          { id: "violet", label: "violet", color: "#88B8C8" },
          { id: "magnolia", label: "magnolia", color: "#98C8D8" },
        ],
      },
      {
        id: "fresh-flower",
        label: "Fresh Flower",
        color: "#5A9AB0",
        children: [
          { id: "bergamot", label: "bergamot", color: "#6AAAC0" },
          { id: "waxy", label: "waxy", color: "#7ABACE" },
        ],
      },
    ],
  },
  {
    id: "fruity",
    label: "Fruity",
    color: "#EB8447",
    children: [
      {
        id: "citrus",
        label: "Citrus",
        color: "#F09A60",
        children: [
          { id: "lemon", label: "lemon", color: "#F5B070" },
          { id: "orange", label: "orange", color: "#F8C080" },
          { id: "zesty", label: "zesty", color: "#F6B575" },
        ],
      },
      {
        id: "berry-group",
        label: "Berry",
        color: "#D06858",
        children: [
          { id: "berry", label: "berry", color: "#DC7868" },
          { id: "fruity", label: "fruity", color: "#E88878" },
        ],
      },
      {
        id: "drupe",
        label: "Drupe",
        color: "#C8785A",
        children: [
          { id: "peach", label: "peach", color: "#D88868" },
          { id: "sweet", label: "sweet", color: "#E09878" },
        ],
      },
    ],
  },
  {
    id: "green-woody",
    label: "Grass & Trees",
    color: "#D65046",
    children: [
      {
        id: "woody-group",
        label: "Woody",
        color: "#C86860",
        children: [
          { id: "woody", label: "woody", color: "#D87870" },
          { id: "earthy", label: "earthy", color: "#CC6860" },
          { id: "spicy", label: "spicy", color: "#C06050" },
        ],
      },
      {
        id: "herbal-group",
        label: "Herbal",
        color: "#A85040",
        children: [
          { id: "herbal", label: "herbal", color: "#B86050" },
          { id: "green", label: "green", color: "#C87060" },
          { id: "fresh", label: "fresh", color: "#B86858" },
          { id: "cool", label: "cool", color: "#A86050" },
          { id: "pine", label: "pine", color: "#B86858" },
        ],
      },
    ],
  },
  {
    id: "spicy-warm",
    label: "Spicy / Warm",
    color: "#9386BC",
    children: [
      {
        id: "spice",
        label: "Spice",
        color: "#B04828",
        children: [
          { id: "clove", label: "clove", color: "#C05838" },
          { id: "pepper", label: "pepper", color: "#A84028" },
          { id: "warm", label: "warm", color: "#B84830" },
        ],
      },
      {
        id: "balsamic-grp",
        label: "Balsamic",
        color: "#904030",
        children: [
          { id: "vanilla", label: "vanilla", color: "#A05040" },
          { id: "resinous", label: "resinous", color: "#985040" },
        ],
      },
    ],
  },
  {
    id: "musky",
    label: "Musky / Animal",
    color: "#E5AD57",
    children: [
      {
        id: "musky-grp",
        label: "Musky",
        color: "#8A68A0",
        children: [
          { id: "musky", label: "musky", color: "#9A78B0" },
          { id: "powdery", label: "powdery", color: "#AA88C0" },
        ],
      },
      {
        id: "animal-grp",
        label: "Animal",
        color: "#6A4878",
        children: [
          { id: "animalic", label: "animalic", color: "#7A5888" },
          { id: "leather", label: "leather", color: "#8A6898" },
        ],
      },
    ],
  },
  {
    id: "aquatic",
    label: "Aquatic / Clean",
    color: "#D07069",
    children: [
      {
        id: "aquatic-grp",
        label: "Aquatic",
        color: "#4890B0",
        children: [
          { id: "aquatic", label: "aquatic", color: "#58A0C0" },
          { id: "clean", label: "clean", color: "#68B0D0" },
          { id: "lilac", label: "lilac", color: "#78B0C8" },
        ],
      },
      {
        id: "ozonic",
        label: "Ozonic",
        color: "#3070A0",
        children: [
          { id: "ozonic", label: "ozonic", color: "#4080B0" },
          { id: "marine", label: "marine", color: "#5090C0" },
        ],
      },
    ],
  },
  {
    id: "sweet",
    label: "Sweet",
    color: "#D57FC0",
    children: [
      {
        id: "honey-grp",
        label: "Honey",
        color: "#D8A080",
        children: [
          { id: "honey", label: "honey", color: "#E0B090" },
          { id: "caramel", label: "caramel", color: "#D8A878" },
        ],
      },
      {
        id: "candy-grp",
        label: "Candy",
        color: "#C87888",
        children: [
          { id: "candy", label: "candy", color: "#D88898" },
          { id: "cotton-candy", label: "cotton candy", color: "#E098A8" },
        ],
      },
    ],
  },
  {
    id: "woody",
    label: "Woody / Earthy",
    color: "#B7A99D",
    children: [
      {
        id: "wood-grp",
        label: "Wood",
        color: "#9A7250",
        children: [
          { id: "cedarwood", label: "cedarwood", color: "#AA8260" },
          { id: "sandalwood", label: "sandalwood", color: "#B89270" },
        ],
      },
      {
        id: "earth-grp",
        label: "Earthy",
        color: "#7A5830",
        children: [
          { id: "moss", label: "moss", color: "#8A6840" },
          { id: "soil", label: "soil", color: "#8C6838" },
        ],
      },
    ],
  },
  {
    id: "medicinal",
    label: "Medicinal",
    color: "#3B7E58",
    children: [
      {
        id: "med-grp",
        label: "Medicinal",
        color: "#5AA090",
        children: [
          { id: "medicinal", label: "medicinal", color: "#6AB0A0" },
          { id: "camphor", label: "camphor", color: "#7AC0B0" },
        ],
      },
      {
        id: "minty",
        label: "Minty",
        color: "#40A888",
        children: [
          { id: "mint", label: "mint", color: "#50B898" },
          { id: "menthol", label: "menthol", color: "#60C8A8" },
        ],
      },
    ],
  },
  {
    id: "fermented",
    label: "Fermented",
    color: "#808080",
    children: [
      {
        id: "vinous",
        label: "Vinous",
        color: "#C8A448",
        children: [
          { id: "wine", label: "wine", color: "#D8B458" },
          { id: "fermented", label: "fermented", color: "#C8A040" },
        ],
      },
      {
        id: "cheesy",
        label: "Cheesy",
        color: "#A88030",
        children: [
          { id: "cheese", label: "cheese", color: "#B89040" },
          { id: "buttery", label: "buttery", color: "#C8A050" },
        ],
      },
    ],
  },
];

/* build flat color map */
function buildColorMap(tree) {
  const map = {};
  const walk = (nodes) =>
    nodes.forEach((n) => {
      map[n.id] = n.color;
      if (n.label) map[n.label.toLowerCase()] = n.color;
      if (n.children) walk(n.children);
    });
  walk(tree);
  return map;
}
const ODOR_COLOR_MAP = buildColorMap(ODOR_TREE);
ODOR_COLOR_MAP["sensory"] = "#B7A99D";

// function getCompoundColor(c, level) {
//   if (level === "primary")
//     return (
//       ODOR_COLOR_MAP[c.sensoryCat?.toLowerCase()] ||
//       ODOR_COLOR_MAP[c.olfactoryCat?.toLowerCase()] ||
//       "#A1A1AA"
//     );
//   if (level === "secondary")
//     return ODOR_COLOR_MAP[c.olfactoryCat?.toLowerCase()] || "#A1A1AA";
//   if (level === "tertiary") {
//     const d = c.descriptors?.[0];
//     return d ? ODOR_COLOR_MAP[d.toLowerCase()] || "#A1A1AA" : "#A1A1AA";
//   }
//   return "#0D9488";
// }

// function compoundMatchesNode(c, node) {
//   if (!node) return true;
//   const lv = node._level;
//   if (lv === "primary")
//     return (
//       (node.children || []).some(
//         (sec) =>
//           c.olfactoryCat?.toLowerCase() === sec.label.toLowerCase() ||
//           (sec.children || []).some((t) =>
//             c.descriptors
//               ?.map((d) => d.toLowerCase())
//               .includes(t.label.toLowerCase()),
//           ),
//       ) ||
//       c.sensoryCat?.toLowerCase() === node.label.toLowerCase() ||
//       c.olfactoryCat?.toLowerCase() === node.label.toLowerCase()
//     );
//   if (lv === "secondary")
//     return (
//       c.olfactoryCat?.toLowerCase() === node.label.toLowerCase() ||
//       (node.children || []).some((t) =>
//         c.descriptors
//           ?.map((d) => d.toLowerCase())
//           .includes(t.label.toLowerCase()),
//       )
//     );
//   if (lv === "tertiary")
//     return c.descriptors
//       ?.map((d) => d.toLowerCase())
//       .includes(node.label.toLowerCase());
//   return true;
// }

/* ── SMALL HELPERS ────────────────────────────────────────────────── */
function GlobalToast({ message, type = "error", onDismiss }) {
  useEffect(() => {
    const t = setTimeout(onDismiss, 5000);
    return () => clearTimeout(t);
  }, [onDismiss]);
  const st =
    type === "error"
      ? { bg: "#FEF2F2", border: "#FECACA", icon: "#EF4444", text: "#991B1B" }
      : { bg: "#FFFBEB", border: "#FDE68A", icon: "#F59E0B", text: "#92400E" };
  return (
    <div
      style={{
        position: "fixed",
        top: 16,
        left: "50%",
        transform: "translateX(-50%)",
        zIndex: 99999,
        display: "flex",
        alignItems: "center",
        gap: 10,
        background: st.bg,
        border: `1px solid ${st.border}`,
        borderRadius: 10,
        padding: "12px 16px",
        maxWidth: 480,
        boxShadow: "0 4px 20px rgba(0,0,0,0.10)",
        fontFamily: "'DM Sans',sans-serif",
      }}
    >
      <svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke={st.icon}
        strokeWidth="2"
        strokeLinecap="round"
        style={{ flexShrink: 0 }}
      >
        <circle cx="12" cy="12" r="10" />
        <line x1="12" y1="8" x2="12" y2="12" />
        <line x1="12" y1="16" x2="12.01" y2="16" />
      </svg>
      <span style={{ fontSize: 13, color: st.text, fontWeight: 500, flex: 1 }}>
        {message}
      </span>
      <button
        onClick={onDismiss}
        style={{
          background: "none",
          border: "none",
          cursor: "pointer",
          color: st.icon,
          padding: 0,
          display: "flex",
          alignItems: "center",
        }}
      >
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
        >
          <line x1="18" y1="6" x2="6" y2="18" />
          <line x1="6" y1="6" x2="18" y2="18" />
        </svg>
      </button>
    </div>
  );
}
class ErrorBoundary extends React.Component {
  constructor(p) {
    super(p);
    this.state = { crashed: false };
  }
  componentDidCatch(e) {
    this.setState({ crashed: true, error: e?.message || String(e) });
  }
  render() {
    if (this.state.crashed)
      return (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            minHeight: "60vh",
            gap: 16,
            fontFamily: "DM Sans,sans-serif",
          }}
        >
          <button
            onClick={() => this.setState({ crashed: false })}
            style={{
              background: "#0D9488",
              color: "#fff",
              border: "none",
              borderRadius: 8,
              padding: "9px 20px",
              fontSize: 13,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Reload
          </button>
        </div>
      );
    return this.props.children;
  }
}
function VerifiedBadge({ verified }) {
  const h = verified === "human";
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 3,
        fontSize: 8.5,
        fontWeight: 700,
        letterSpacing: "0.06em",
        textTransform: "uppercase",
        padding: "2px 7px",
        borderRadius: 4,
        background: h ? "#DCFCE7" : "#EDE9FE",
        color: h ? "#166534" : "#6D28D9",
        border: `1px solid ${h ? "#BBF7D0" : "#DDD6FE"}`,
        whiteSpace: "nowrap",
      }}
    >
      {h ? (
        <svg
          width="8"
          height="8"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
        >
          <polyline points="20 6 9 17 4 12" />
        </svg>
      ) : (
        <svg
          width="8"
          height="8"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
        >
          <path d="M12 2l1.5 4.5L18 8l-4.5 1.5L12 14l-1.5-4.5L6 8l4.5-1.5z" />
        </svg>
      )}
      {h ? "Human-verified" : "AI-predicted"}
    </span>
  );
}
function OdorTaxonomy({
  sensoryCat,
  olfactoryCat,
  descriptors,
  compact = false,
}) {
  const safeDesc = descriptors || [],
    shown = compact ? safeDesc.slice(0, 5) : safeDesc;
  const lw = 68,
    rowLabel = (text) => (
      <span
        style={{
          fontSize: 9.5,
          fontWeight: 600,
          color: "#71717A",
          letterSpacing: "0.08em",
          textTransform: "uppercase",
          width: lw,
          flexShrink: 0,
          display: "inline-block",
          paddingTop: 2,
        }}
      >
        {text}
      </span>
    );
  const pill = (style, text) => (
    <span
      key={text}
      style={{
        fontSize: 11,
        fontWeight: 500,
        borderRadius: 5,
        padding: "2px 8px",
        lineHeight: 1.5,
        display: "inline-block",
        whiteSpace: "nowrap",
        ...style,
      }}
    >
      {text}
    </span>
  );
  const secCol = ODOR_COLOR_MAP[olfactoryCat?.toLowerCase()] || "#A1A1AA";
  if (!sensoryCat && !olfactoryCat && safeDesc.length === 0)
    return (
      <span style={{ fontSize: 11.5, color: "#A1A1AA", fontStyle: "italic" }}>
        Odor profile not available
      </span>
    );
  return (
    <div
      style={{ display: "flex", flexDirection: "column", gap: compact ? 5 : 8 }}
    >
      {sensoryCat && (
        <div style={{ display: "flex", alignItems: "center" }}>
          {rowLabel("Primary")}
          {pill(
            {
              color: ODOR_COLOR_MAP[sensoryCat?.toLowerCase()] || "#B7A99D",
              background:
                (ODOR_COLOR_MAP[sensoryCat?.toLowerCase()] || "#B7A99D") + "22",
              fontWeight: 700,
            },
            sensoryCat,
          )}
        </div>
      )}
      {olfactoryCat && (
        <div style={{ display: "flex", alignItems: "center" }}>
          {rowLabel("Secondary")}
          {pill(
            { color: secCol, background: secCol + "22", fontWeight: 600 },
            olfactoryCat,
          )}
        </div>
      )}
      {safeDesc.length > 0 && (
        <div style={{ display: "flex", alignItems: "flex-start" }}>
          {rowLabel("Tertiary")}
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: 3,
              flex: 1,
              minWidth: 0,
            }}
          >
            {shown.map((d) => {
              const col = ODOR_COLOR_MAP[d.toLowerCase()] || "#71717A";
              return pill(
                {
                  fontWeight: 500,
                  color: col,
                  background: col + "1A",
                  border: `1px solid ${col}55`,
                },
                d,
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

/* ── 3D MOL VIEWER ───────────────────────────────────────────────── */
const CPK = {
  C: { r: 7.7, col: [60, 60, 60] },
  O: { r: 6.6, col: [220, 60, 60] },
  H: { r: 5.0, col: [240, 240, 240] },
  N: { r: 7.0, col: [60, 100, 220] },
  X: { r: 5.8, col: [140, 140, 140] },
};
function Mol3D() {
  const ref = useRef(null),
    rotRef = useRef({ rx: 0.38, ry: 0.5 }),
    dragRef = useRef(null),
    rafRef = useRef(null);
  const atoms = useRef([
    { t: "O", x: 0, y: 0, z: 0 },
    { t: "C", x: 42, y: 0, z: 0 },
    { t: "C", x: 63, y: 36, z: 0 },
    { t: "C", x: 21, y: -36, z: 14 },
    { t: "C", x: 63, y: -28, z: -18 },
    { t: "C", x: 84, y: 40, z: 28 },
    { t: "C", x: 42, y: 68, z: 10 },
    { t: "C", x: -28, y: -18, z: 24 },
    { t: "C", x: -42, y: 18, z: -12 },
    { t: "C", x: -56, y: -36, z: 8 },
    { t: "H", x: 84, y: 10, z: 42 },
    { t: "H", x: -10, y: 42, z: -28 },
  ]).current;
  const bonds = [
    [0, 1],
    [1, 2],
    [1, 3],
    [1, 4],
    [2, 5],
    [2, 6],
    [3, 7],
    [7, 8],
    [7, 9],
    [0, 8],
  ];
  const render = useCallback(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d"),
      W = canvas.offsetWidth,
      H = canvas.offsetHeight;
    canvas.width = W * devicePixelRatio;
    canvas.height = H * devicePixelRatio;
    ctx.scale(devicePixelRatio, devicePixelRatio);
    ctx.clearRect(0, 0, W, H);
    const { rx, ry } = rotRef.current,
      cX = Math.cos(rx),
      sX = Math.sin(rx),
      cY = Math.cos(ry),
      sY = Math.sin(ry),
      scale = Math.min(W, H) / 280;
    const project = (a) => {
      const x1 = a.x * cY + a.z * sY,
        z1 = -a.x * sY + a.z * cY,
        y1 = a.y * cX - z1 * sX,
        z2 = a.y * sX + z1 * cX,
        fov = 320,
        sc = fov / (fov + z2);
      return {
        ...a,
        sx: W / 2 + x1 * sc * scale,
        sy: H / 2 + y1 * sc * scale,
        sz: z2,
        sc,
      };
    };
    const proj = atoms.map(project);
    bonds.forEach(([i, j]) => {
      const a = proj[i],
        b = proj[j],
        d = Math.max(0, Math.min(1, ((a.sz + b.sz) / 2 + 80) / 160));
      ctx.beginPath();
      ctx.moveTo(a.sx, a.sy);
      ctx.lineTo(b.sx, b.sy);
      ctx.strokeStyle = `rgba(90,110,100,${0.25 + d * 0.35})`;
      ctx.lineWidth = (1.2 + d * 1.4) * scale;
      ctx.lineCap = "round";
      ctx.stroke();
    });
    [...proj]
      .sort((a, b) => a.sz - b.sz)
      .forEach((n) => {
        const cpk = CPK[n.t] || CPK.X,
          [r0, g0, b0] = cpk.col,
          rad = cpk.r * n.sc * scale * 2.8,
          gx = n.sx - rad * 0.28,
          gy = n.sy - rad * 0.32,
          g = ctx.createRadialGradient(gx, gy, rad * 0.04, n.sx, n.sy, rad),
          diff = 0.55 + 0.8 * 0.8,
          ri = Math.min(255, Math.round(r0 * diff)),
          gi = Math.min(255, Math.round(g0 * diff)),
          bi = Math.min(255, Math.round(b0 * diff));
        g.addColorStop(
          0,
          `rgba(${Math.min(255, Math.round(r0 * 0.3 + 200))},${Math.min(255, Math.round(g0 * 0.3 + 200))},${Math.min(255, Math.round(b0 * 0.3 + 200))},1)`,
        );
        g.addColorStop(0.35, `rgba(${ri},${gi},${bi},1)`);
        g.addColorStop(
          1,
          `rgba(${Math.round(r0 * 0.3)},${Math.round(g0 * 0.3)},${Math.round(b0 * 0.3)},.9)`,
        );
        ctx.beginPath();
        ctx.arc(n.sx, n.sy, rad, 0, Math.PI * 2);
        ctx.fillStyle = g;
        ctx.fill();
        const sg = ctx.createRadialGradient(
          n.sx - rad * 0.3,
          n.sy - rad * 0.35,
          0,
          n.sx - rad * 0.1,
          n.sy - rad * 0.1,
          rad * 0.55,
        );
        sg.addColorStop(0, "rgba(255,255,255,.82)");
        sg.addColorStop(1, "rgba(255,255,255,0)");
        ctx.beginPath();
        ctx.arc(n.sx, n.sy, rad, 0, Math.PI * 2);
        ctx.fillStyle = sg;
        ctx.fill();
      });
  }, [atoms, bonds]);
  useEffect(() => {
    render();
  }, [render]);
  const sd = (cx, cy) => {
    dragRef.current = { cx, cy, rx: rotRef.current.rx, ry: rotRef.current.ry };
  };
  const md = (cx, cy) => {
    if (!dragRef.current) return;
    const dx = cx - dragRef.current.cx,
      dy = cy - dragRef.current.cy;
    rotRef.current = {
      rx: dragRef.current.rx + dy * 0.011,
      ry: dragRef.current.ry + dx * 0.011,
    };
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(render);
  };
  const ed = () => {
    dragRef.current = null;
  };
  return (
    <canvas
      ref={ref}
      onMouseDown={(e) => sd(e.clientX, e.clientY)}
      onMouseMove={(e) => md(e.clientX, e.clientY)}
      onMouseUp={ed}
      onMouseLeave={ed}
      onTouchStart={(e) => {
        const t = e.touches[0];
        sd(t.clientX, t.clientY);
      }}
      onTouchMove={(e) => {
        const t = e.touches[0];
        md(t.clientX, t.clientY);
      }}
      onTouchEnd={ed}
      style={{
        width: "100%",
        height: "100%",
        display: "block",
        cursor: "grab",
      }}
    />
  );
}
function Mol3DModal({ compound, onClose }) {
  useEffect(() => {
    const h = (e) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", h);
    return () => document.removeEventListener("keydown", h);
  }, [onClose]);
  return (
    <div
      onClick={onClose}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 999,
        background: "rgba(0,0,0,0.4)",
        backdropFilter: "blur(6px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: "#FFFFFF",
          border: "1px solid #E4E4E7",
          borderRadius: 14,
          boxShadow: "0 8px 16px rgba(0,0,0,0.06),0 24px 64px rgba(0,0,0,0.14)",
          overflow: "hidden",
          width: 420,
          display: "flex",
          flexDirection: "column",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "14px 18px",
            borderBottom: "1px solid #F4F4F5",
          }}
        >
          <div>
            <div style={{ fontSize: 15, fontWeight: 700, color: "#18181B" }}>
              {compound.name}
            </div>
            <div
              style={{
                fontSize: 10.5,
                color: "#71717A",
                fontFamily: "'DM Mono',monospace",
                marginTop: 2,
              }}
            >
              {compound.formula} · CID {compound.cid}
            </div>
          </div>
          <button
            onClick={onClose}
            style={{
              width: 28,
              height: 28,
              borderRadius: 7,
              border: "1px solid #E4E4E7",
              background: "#F4F4F5",
              color: "#3F3F46",
              cursor: "pointer",
              fontSize: 16,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            ×
          </button>
        </div>
        <div style={{ height: 300, background: "#FAFAFA" }}>
          <Mol3D />
        </div>
        <div
          style={{
            padding: "10px 18px 14px",
            background: "#FAFAFA",
            borderTop: "1px solid #F4F4F5",
          }}
        >
          <div
            style={{
              fontSize: 9,
              fontWeight: 700,
              letterSpacing: "0.12em",
              color: "#71717A",
              textTransform: "uppercase",
              marginBottom: 5,
            }}
          >
            SMILES
          </div>
          <div
            style={{
              fontFamily: "'DM Mono',monospace",
              fontSize: 10.5,
              color: "#3F3F46",
              wordBreak: "break-all",
              lineHeight: 1.7,
            }}
          >
            {compound.smiles}
          </div>
        </div>
      </div>
    </div>
  );
}
function Mol2D() {
  const C = "rgba(30,60,50,0.82)",
    O = "#d44",
    lw = 1.55;
  return (
    <svg
      viewBox="0 0 110 78"
      style={{ width: "100%", height: "100%" }}
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect width="110" height="78" fill="#ffffff" rx="6" />
      <line
        x1="18"
        y1="50"
        x2="28"
        y2="42"
        stroke={C}
        strokeWidth={lw}
        strokeLinecap="round"
      />
      <line
        x1="28"
        y1="42"
        x2="42"
        y2="42"
        stroke={C}
        strokeWidth={lw}
        strokeLinecap="round"
      />
      <line
        x1="42"
        y1="42"
        x2="52"
        y2="50"
        stroke={C}
        strokeWidth={lw}
        strokeLinecap="round"
      />
      <line
        x1="52"
        y1="50"
        x2="66"
        y2="50"
        stroke={C}
        strokeWidth={lw}
        strokeLinecap="round"
      />
      <line
        x1="66"
        y1="50"
        x2="76"
        y2="42"
        stroke={C}
        strokeWidth={lw}
        strokeLinecap="round"
      />
      <line
        x1="67.5"
        y1="52"
        x2="77.5"
        y2="44"
        stroke={C}
        strokeWidth={lw * 0.7}
        strokeLinecap="round"
      />
      <line
        x1="76"
        y1="42"
        x2="86"
        y2="46"
        stroke={C}
        strokeWidth={lw}
        strokeLinecap="round"
      />
      <line
        x1="76"
        y1="42"
        x2="82"
        y2="32"
        stroke={C}
        strokeWidth={lw}
        strokeLinecap="round"
      />
      <line
        x1="42"
        y1="42"
        x2="42"
        y2="30"
        stroke={C}
        strokeWidth={lw}
        strokeLinecap="round"
      />
      <text
        x="39"
        y="26"
        fontSize="8"
        fontFamily="sans-serif"
        fill={O}
        fontWeight="600"
      >
        OH
      </text>
      <line
        x1="42"
        y1="42"
        x2="30"
        y2="34"
        stroke={C}
        strokeWidth={lw}
        strokeLinecap="round"
      />
      <line
        x1="30"
        y1="34"
        x2="20"
        y2="38"
        stroke={C}
        strokeWidth={lw}
        strokeLinecap="round"
      />
      <line
        x1="31"
        y1="36"
        x2="21"
        y2="40"
        stroke={C}
        strokeWidth={lw * 0.7}
        strokeLinecap="round"
      />
      <text x="10" y="42" fontSize="7.5" fontFamily="sans-serif" fill={C}>
        CH₂
      </text>
      <line
        x1="42"
        y1="42"
        x2="52"
        y2="34"
        stroke={C}
        strokeWidth={lw}
        strokeLinecap="round"
      />
      <text x="52" y="30" fontSize="7.5" fontFamily="sans-serif" fill={C}>
        CH₃
      </text>
      <text x="86" y="50" fontSize="7.5" fontFamily="sans-serif" fill={C}>
        CH₃
      </text>
      <text x="82" y="28" fontSize="7.5" fontFamily="sans-serif" fill={C}>
        CH₃
      </text>
    </svg>
  );
}
function SmilesBadge({ smiles, maxLen = 22 }) {
  const [open, setOpen] = useState(false);
  if (!smiles)
    return (
      <span
        style={{
          fontFamily: "'DM Mono',monospace",
          fontSize: 10.5,
          color: "#A1A1AA",
          background: "#F4F4F5",
          borderRadius: 5,
          padding: "4px 8px",
        }}
      >
        N/A
      </span>
    );
  const tr = smiles.length > maxLen;
  return (
    <div style={{ position: "relative", display: "inline-block" }}>
      <div
        onClick={(e) => {
          e.stopPropagation();
          if (tr) setOpen((v) => !v);
        }}
        style={{
          fontFamily: "'DM Mono',monospace",
          fontSize: 10.5,
          color: "#3F3F46",
          background: "#F4F4F5",
          borderRadius: 5,
          padding: "4px 8px",
          lineHeight: 1.5,
          cursor: tr ? "pointer" : "default",
          whiteSpace: "nowrap",
          userSelect: "none",
        }}
      >
        {tr ? smiles.slice(0, maxLen) + "…" : smiles}
        {tr && (
          <span
            style={{
              marginLeft: 4,
              fontSize: 9,
              color: "#0D9488",
              fontWeight: 700,
            }}
          >
            {open ? "▲" : "▼"}
          </span>
        )}
      </div>
      {open && tr && (
        <div
          onClick={(e) => e.stopPropagation()}
          style={{
            position: "absolute",
            bottom: "calc(100% + 5px)",
            left: 0,
            zIndex: 300,
            background: "#FFFFFF",
            border: "1px solid #E4E4E7",
            borderRadius: 8,
            padding: "10px 12px",
            boxShadow: "0 2px 8px rgba(0,0,0,0.06),0 8px 24px rgba(0,0,0,0.09)",
            minWidth: 200,
            maxWidth: 300,
          }}
        >
          <div
            style={{
              fontFamily: "'DM Mono',monospace",
              fontSize: 10.5,
              color: "#18181B",
              wordBreak: "break-all",
              lineHeight: 1.7,
              userSelect: "all",
            }}
          >
            {smiles}
          </div>
        </div>
      )}
    </div>
  );
}

/* ── POINT CLOUD ─────────────────────────────────────────────────── */
function mulberry32(s) {
  return function () {
    s |= 0;
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function gen3DCloud(seed) {
  const rng = mulberry32(seed),
    pts = [],
    gauss = () => {
      const u = rng() + 1e-9,
        v = rng();
      return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
    };
  // Each cluster maps to primary + its secondaries + tertiaries from ODOR_TREE
  // We pre-build the cluster specs here (mirroring ODOR_TREE structure)
  const clusterDefs = [
    {
      primary: "floral",
      color: "#4B769B",
      cx: 0.28,
      cy: 0.3,
      cz: 0.4,
      rx: 0.13,
      ry: 0.17,
      rz: 0.12,
      n: 280,
      secondaries: ["sweet-flower", "green-flower", "fresh-flower"],
      tertiaries: {
        "sweet-flower": ["rose", "jasmine", "lavender"],
        "green-flower": ["violet", "magnolia"],
        "fresh-flower": ["bergamot", "waxy"],
      },
    },
    {
      primary: "fruity",
      color: "#EB8447",
      cx: 0.62,
      cy: 0.22,
      cz: 0.55,
      rx: 0.09,
      ry: 0.11,
      rz: 0.09,
      n: 150,
      secondaries: ["citrus", "berry-group", "drupe"],
      tertiaries: {
        citrus: ["lemon", "orange", "zesty"],
        "berry-group": ["berry", "fruity"],
        drupe: ["peach", "sweet"],
      },
    },
    {
      primary: "green-woody",
      color: "#D65046",
      cx: 0.72,
      cy: 0.52,
      cz: 0.35,
      rx: 0.11,
      ry: 0.1,
      rz: 0.1,
      n: 200,
      secondaries: ["woody-group", "herbal-group"],
      tertiaries: {
        "woody-group": ["woody", "earthy", "spicy"],
        "herbal-group": ["herbal", "green", "fresh", "cool", "pine"],
      },
    },
    {
      primary: "spicy-warm",
      color: "#9386BC",
      cx: 0.5,
      cy: 0.68,
      cz: 0.6,
      rx: 0.17,
      ry: 0.1,
      rz: 0.14,
      n: 230,
      secondaries: ["spice", "balsamic-grp"],
      tertiaries: {
        spice: ["clove", "pepper", "warm"],
        "balsamic-grp": ["vanilla", "resinous"],
      },
    },
    {
      primary: "musky",
      color: "#E5AD57",
      cx: 0.18,
      cy: 0.62,
      cz: 0.45,
      rx: 0.09,
      ry: 0.13,
      rz: 0.08,
      n: 140,
      secondaries: ["musky-grp", "animal-grp"],
      tertiaries: {
        "musky-grp": ["musky", "powdery"],
        "animal-grp": ["animalic", "leather"],
      },
    },
    {
      primary: "aquatic",
      color: "#D07069",
      cx: 0.84,
      cy: 0.3,
      cz: 0.5,
      rx: 0.08,
      ry: 0.1,
      rz: 0.09,
      n: 120,
      secondaries: ["aquatic-grp", "ozonic"],
      tertiaries: {
        "aquatic-grp": ["aquatic", "clean", "lilac"],
        ozonic: ["ozonic", "marine"],
      },
    },
    {
      primary: "sweet",
      color: "#D57FC0",
      cx: 0.42,
      cy: 0.42,
      cz: 0.5,
      rx: 0.2,
      ry: 0.17,
      rz: 0.16,
      n: 310,
      secondaries: ["honey-grp", "candy-grp"],
      tertiaries: {
        "honey-grp": ["honey", "caramel"],
        "candy-grp": ["candy", "cotton-candy"],
      },
    },
    {
      primary: "woody",
      color: "#B7A99D",
      cx: 0.65,
      cy: 0.78,
      cz: 0.42,
      rx: 0.09,
      ry: 0.08,
      rz: 0.09,
      n: 110,
      secondaries: ["wood-grp", "earth-grp"],
      tertiaries: {
        "wood-grp": ["cedarwood", "sandalwood"],
        "earth-grp": ["moss", "soil"],
      },
    },
    {
      primary: "medicinal",
      color: "#3B7E58",
      cx: 0.15,
      cy: 0.55,
      cz: 0.35,
      rx: 0.08,
      ry: 0.1,
      rz: 0.08,
      n: 90,
      secondaries: ["med-grp", "minty"],
      tertiaries: {
        "med-grp": ["medicinal", "camphor"],
        minty: ["mint", "menthol"],
      },
    },
    {
      primary: "fermented",
      color: "#808080",
      cx: 0.8,
      cy: 0.65,
      cz: 0.55,
      rx: 0.08,
      ry: 0.09,
      rz: 0.08,
      n: 80,
      secondaries: ["vinous", "cheesy"],
      tertiaries: {
        vinous: ["wine", "fermented"],
        cheesy: ["cheese", "buttery"],
      },
    },
  ];

  clusterDefs.forEach((cl) => {
    const secIds = cl.secondaries;
    // const terIds = Object.values(cl.tertiaries).flat();
    const secCount = secIds.length;
    // const terCountPerSec = Object.fromEntries(
    //   secIds.map((s) => [s, (cl.tertiaries[s] || []).length]),
    // );
    for (let i = 0; i < cl.n; i++) {
      // assign secondary proportionally
      const secIdx = Math.floor(rng() * secCount);
      const secondary = secIds[secIdx];
      const terts = cl.tertiaries[secondary] || [];
      const tertiary = terts.length
        ? terts[Math.floor(rng() * terts.length)]
        : null;
      pts.push({
        x: Math.max(0.01, Math.min(0.99, cl.cx + gauss() * cl.rx)),
        y: Math.max(0.01, Math.min(0.99, cl.cy + gauss() * cl.ry)),
        z: Math.max(0.01, Math.min(0.99, cl.cz + gauss() * cl.rz)),
        r: 0.9 + rng() * 1.3,
        a: 0.22 + rng() * 0.42,
        primary: cl.primary,
        secondary,
        tertiary,
        color: cl.color,
      });
    }
  });

  const armDefs = [
    {
      p0: [0.28, 0.3, 0.4],
      p1: [0.42, 0.42, 0.5],
      n: 55,
      primary: "floral",
      secondary: "sweet-flower",
      tertiary: "rose",
      color: "#4B769B",
    },
    {
      p0: [0.42, 0.42, 0.5],
      p1: [0.62, 0.22, 0.55],
      n: 42,
      primary: "fruity",
      secondary: "citrus",
      tertiary: "lemon",
      color: "#EB8447",
    },
    {
      p0: [0.42, 0.42, 0.5],
      p1: [0.5, 0.68, 0.6],
      n: 50,
      primary: "sweet",
      secondary: "honey-grp",
      tertiary: "honey",
      color: "#D57FC0",
    },
    {
      p0: [0.5, 0.68, 0.6],
      p1: [0.65, 0.78, 0.42],
      n: 35,
      primary: "woody",
      secondary: "wood-grp",
      tertiary: "cedarwood",
      color: "#B7A99D",
    },
    {
      p0: [0.18, 0.62, 0.45],
      p1: [0.28, 0.3, 0.4],
      n: 28,
      primary: "musky",
      secondary: "musky-grp",
      tertiary: "musky",
      color: "#E5AD57",
    },
    {
      p0: [0.84, 0.3, 0.5],
      p1: [0.62, 0.22, 0.55],
      n: 24,
      primary: "aquatic",
      secondary: "ozonic",
      tertiary: "marine",
      color: "#D07069",
    },
  ];
  armDefs.forEach((arm) => {
    const [x0, y0, z0] = arm.p0,
      [x1, y1, z1] = arm.p1;
    for (let i = 0; i < arm.n; i++) {
      const t = rng(),
        j = 0.022;
      pts.push({
        x: Math.max(
          0.01,
          Math.min(0.99, x0 + (x1 - x0) * t + (rng() - 0.5) * j),
        ),
        y: Math.max(
          0.01,
          Math.min(0.99, y0 + (y1 - y0) * t + (rng() - 0.5) * j),
        ),
        z: Math.max(
          0.01,
          Math.min(0.99, z0 + (z1 - z0) * t + (rng() - 0.5) * j * 1.5),
        ),
        r: 0.6 + rng() * 0.8,
        a: 0.16 + rng() * 0.22,
        primary: arm.primary,
        secondary: arm.secondary,
        tertiary: arm.tertiary,
        color: arm.color,
      });
    }
  });
  return pts;
}
const CLOUD_PTS = gen3DCloud(0xc0ffee42);

// Match a cloud point to the hovered/locked node — progressively narrowing at each level
function cloudPtMatchesNode(pt, hn) {
  if (!hn) return false;
  const lvl = hn._level;
  if (lvl === "primary") return pt.primary === hn.id;
  if (lvl === "secondary") return pt.secondary === hn.id;
  if (lvl === "tertiary")
    return pt.tertiary === hn.id || pt.secondary === hn._parentSecondary;
  return false;
}

/* ── EMBEDDING CANVAS ────────────────────────────────────────────── */
function EmbeddingCanvas({
  compounds,
  onNodeClick,
  highlightedId,
  flashId,
  hoveredNode,
  targetPos,
}) {
  const ref = useRef(null),
    raf = useRef(null),
    hovRef = useRef(null),
    flashRef = useRef({ id: null, t: 0 }),
    camRef = useRef({ rx: 0.38, ry: -0.25 }),
    dragRef = useRef(null),
    hovNodeRef = useRef(null);
  const [hov, setHov] = useState(null),
    [tooltip, setTooltip] = useState(null),
    [isDragging, setIsDragging] = useState(false);
  useEffect(() => {
    hovRef.current = hov;
  }, [hov]);
  useEffect(() => {
    if (flashId != null) flashRef.current = { id: flashId, t: 0 };
  }, [flashId]);
  useEffect(() => {
    hovNodeRef.current = hoveredNode;
  }, [hoveredNode]);

  const rot3D = useCallback((x, y, z, rx, ry) => {
    const x1 = x * Math.cos(ry) + z * Math.sin(ry),
      z1 = -x * Math.sin(ry) + z * Math.cos(ry),
      y1 = y * Math.cos(rx) - z1 * Math.sin(rx),
      z2 = y * Math.sin(rx) + z1 * Math.cos(rx);
    return [x1, y1, z2];
  }, []);
  const project = useCallback(
    (x, y, z, W, H, rx, ry) => {
      const cx = x - 0.5,
        cy = y - 0.5,
        cz = z - 0.5,
        [rx3, ry3, rz3] = rot3D(cx, cy, cz, rx, ry),
        fov = 2.2,
        sc = fov / (fov + rz3),
        S = Math.min(W, H) * 0.85;
      return {
        px: W / 2 + rx3 * sc * S,
        py: H / 2 + ry3 * sc * S,
        depth: rz3,
        sc,
      };
    },
    [rot3D],
  );

  function rrect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const resize = () => {
      canvas.width = canvas.offsetWidth * devicePixelRatio;
      canvas.height = canvas.offsetHeight * devicePixelRatio;
      ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);
    const ro =
      typeof ResizeObserver !== "undefined" ? new ResizeObserver(resize) : null;
    if (ro) ro.observe(canvas);
    let frame = 0,
      lastT = 0;
    const draw = () => {
      const W = canvas.offsetWidth,
        H = canvas.offsetHeight,
        { rx, ry } = camRef.current;
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = "#FAFAFA";
      ctx.fillRect(0, 0, W, H);
      const hn = hovNodeRef.current;

      // bg cloud — only color points that belong to the hovered/locked category
      const projected = CLOUD_PTS.map((p, i) => {
        const { px, py, depth } = project(p.x, p.y, p.z, W, H, rx, ry),
          d = (depth + 0.7) / 1.4;
        return {
          px,
          py,
          depth,
          r: p.r * (0.5 + d * 0.7),
          a: p.a * (0.3 + d * 0.7),
          primary: p.primary,
          secondary: p.secondary,
          tertiary: p.tertiary,
          color: p.color,
          _i: i,
        };
      });
      projected.sort((a, b) => a.depth - b.depth);
      projected.forEach((p) => {
        let fillColor;
        if (hn) {
          const matches = cloudPtMatchesNode(p, hn);
          if (matches) {
            // Use the node's own color, with good opacity
            const hex = hn.color || p.color;
            const r = parseInt(hex.slice(1, 3), 16),
              g = parseInt(hex.slice(3, 5), 16),
              b2 = parseInt(hex.slice(5, 7), 16);
            fillColor = `rgba(${r},${g},${b2},${Math.min(0.82, p.a * 2.0)})`;
          } else {
            // Non-matching: dim gray
            fillColor = `rgba(200,200,205,${Math.min(0.18, p.a * 0.35)})`;
          }
        } else {
          fillColor = `rgba(161,161,170,${Math.min(0.45, p.a * 0.9)})`;
        }
        ctx.beginPath();
        ctx.arc(
          p.px,
          p.py,
          Math.max(0.4, p.r * (hn ? 1 : 0.8)),
          0,
          Math.PI * 2,
        );
        ctx.fillStyle = fillColor;
        ctx.fill();
      });

      // target halo
      const T = {
        x: targetPos.x / 100,
        y: targetPos.y / 100,
        z: targetPos.z / 100,
      };
      const { px: tx, py: ty } = project(T.x, T.y, T.z, W, H, rx, ry);
      const halo = ctx.createRadialGradient(tx, ty, 0, tx, ty, 60);
      halo.addColorStop(0, "rgba(13,148,136,0.14)");
      halo.addColorStop(1, "rgba(13,148,136,0)");
      ctx.beginPath();
      ctx.arc(tx, ty, 60, 0, Math.PI * 2);
      ctx.fillStyle = halo;
      ctx.fill();

      // project similar compounds
      const projC = compounds.map((c) => {
        const { px, py, depth } = project(
          c.pos.x / 100,
          c.pos.y / 100,
          c.pos.z / 100,
          W,
          H,
          rx,
          ry,
        );
        return { ...c, px, py, depth };
      });

      // connections
      projC.forEach((c) => {
        const alpha = (c.similarity / 100) * 0.45;
        const lg = ctx.createLinearGradient(tx, ty, c.px, c.py);
        lg.addColorStop(0, `rgba(13,148,136,${alpha})`);
        lg.addColorStop(1, "rgba(13,148,136,0.02)");
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(c.px, c.py);
        ctx.strokeStyle = lg;
        ctx.lineWidth = c.similarity > 85 ? 1.5 : c.similarity > 75 ? 1 : 0.6;
        ctx.setLineDash(c.similarity > 75 ? [] : [3, 5]);
        ctx.stroke();
        ctx.setLineDash([]);
      });

      // flash ripples
      if (flashRef.current.id != null) {
        flashRef.current.t += 1;
        if (flashRef.current.t > 130) flashRef.current = { id: null, t: 0 };
        const fc = projC.find((c) => c.id === flashRef.current.id);
        if (fc)
          [0, 22, 44].forEach((off) => {
            const rt = flashRef.current.t - off;
            if (rt <= 0) return;
            const prog = Math.min(rt / 55, 1),
              a = (1 - prog) * 0.75;
            ctx.beginPath();
            ctx.arc(fc.px, fc.py, 8 + prog * 38, 0, Math.PI * 2);
            ctx.strokeStyle = `rgba(13,148,136,${a})`;
            ctx.lineWidth = 2.2 * (1 - prog);
            ctx.stroke();
          });
      }

      // similar compound nodes — always fully visible, colored by hoveredNode level if set
      [...projC]
        .sort((a, b) => a.depth - b.depth)
        .forEach((c) => {
          const isHov = hovRef.current === c.id,
            isHL = highlightedId === c.id,
            active = isHov || isHL;
          const r = active ? 7.5 : 5;
          // compound nodes always teal — never change color with palette hover
          const nodeColor = c.similarity >= 80 ? "#0D9488" : "#64B5AD";

          if (active) {
            ctx.save();
            ctx.shadowColor = nodeColor;
            ctx.shadowBlur = 14;
            ctx.beginPath();
            ctx.arc(c.px, c.py, r, 0, Math.PI * 2);
            ctx.fillStyle = "transparent";
            ctx.fill();
            ctx.restore();
          }
          ctx.beginPath();
          ctx.arc(c.px, c.py, r, 0, Math.PI * 2);
          ctx.fillStyle = active ? "#FFFFFF" : nodeColor + "CC";
          ctx.fill();
          ctx.beginPath();
          ctx.arc(c.px, c.py, r + 0.8, 0, Math.PI * 2);
          ctx.strokeStyle = nodeColor + (active ? "" : "88");
          ctx.lineWidth = active ? 2 : 1;
          ctx.stroke();

          if (active || c.similarity >= 85) {
            ctx.font = `${active ? "600" : "500"} 10px 'DM Sans',sans-serif`;
            ctx.textAlign = "left";
            const lbl = c.name,
              lw = ctx.measureText(lbl).width,
              lx = c.px + r + 7,
              ly = c.py + 4;
            ctx.fillStyle = "#FFFFFF";
            rrect(ctx, lx - 4, ly - 12, lw + 8, 15, 4);
            ctx.fill();
            ctx.strokeStyle = "#E4E4E7";
            ctx.lineWidth = 0.8;
            ctx.stroke();
            ctx.fillStyle = active ? "#18181B" : "#3F3F46";
            ctx.fillText(lbl, lx, ly);
            ctx.font = "600 9px 'DM Mono',monospace";
            const sim = `${c.similarity}%`,
              sw = ctx.measureText(sim).width;
            ctx.fillStyle = "#CCFBF1";
            rrect(ctx, lx - 4, ly + 4, sw + 8, 11, 3);
            ctx.fill();
            ctx.fillStyle = "#0D9488";
            ctx.fillText(sim, lx, ly + 12);
          }
        });

      // target node — always on top, always teal
      const pulse = (Math.sin(frame * 0.04) + 1) / 2;
      [0, 1, 2].forEach((i) => {
        ctx.beginPath();
        ctx.arc(tx, ty, 14 + i * 10 + pulse * 4, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(13,148,136,${0.22 - i * 0.06})`;
        ctx.lineWidth = 1.2;
        ctx.stroke();
      });
      const tg = ctx.createRadialGradient(tx - 3, ty - 3, 0, tx, ty, 11);
      tg.addColorStop(0, "#2DD4BF");
      tg.addColorStop(0.5, "#0D9488");
      tg.addColorStop(1, "#0F766E");
      ctx.beginPath();
      ctx.arc(tx, ty, 11, 0, Math.PI * 2);
      ctx.fillStyle = tg;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(tx, ty, 4, 0, Math.PI * 2);
      ctx.fillStyle = "#FFFFFF";
      ctx.fill();
      ctx.font = "600 10px 'DM Sans',sans-serif";
      ctx.textAlign = "left";
      const tlbl = "Target",
        tlw = ctx.measureText(tlbl).width,
        tlx = tx + 14,
        tly = ty + 4;
      ctx.fillStyle = "#FFFFFF";
      rrect(ctx, tlx - 4, tly - 12, tlw + 8, 15, 4);
      ctx.fill();
      ctx.strokeStyle = "#D1D5DB";
      ctx.lineWidth = 0.8;
      ctx.stroke();
      ctx.fillStyle = "#0D9488";
      ctx.fillText(tlbl, tlx, tly);

      frame++;
      raf.current = requestAnimationFrame(loop);
    };
    const loop = (t) => {
      if (t - lastT >= 14) {
        lastT = t;
        draw();
      } else raf.current = requestAnimationFrame(loop);
    };
    raf.current = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf.current);
      window.removeEventListener("resize", resize);
      if (ro) ro.disconnect();
    };
  }, [compounds, highlightedId, project, targetPos]);

  const getHit = useCallback(
    (e) => {
      const canvas = ref.current,
        rect = canvas.getBoundingClientRect(),
        W = rect.width,
        H = rect.height,
        { rx, ry } = camRef.current,
        mx = e.clientX - rect.left,
        my = e.clientY - rect.top;
      return (
        compounds.find((c) => {
          const { px, py } = project(
            c.pos.x / 100,
            c.pos.y / 100,
            c.pos.z / 100,
            W,
            H,
            rx,
            ry,
          );
          return Math.hypot(px - mx, py - my) < 14;
        }) || null
      );
    },
    [compounds, project],
  );

  const onMD = useCallback((e) => {
    dragRef.current = {
      x: e.clientX,
      y: e.clientY,
      rx: camRef.current.rx,
      ry: camRef.current.ry,
    };
    setIsDragging(false);
  }, []);
  const onMM = useCallback(
    (e) => {
      if (dragRef.current) {
        const dx = e.clientX - dragRef.current.x,
          dy = e.clientY - dragRef.current.y;
        if (Math.hypot(dx, dy) > 3) setIsDragging(true);
        camRef.current = {
          rx: dragRef.current.rx + dy * 0.008,
          ry: dragRef.current.ry + dx * 0.008,
        };
        setTooltip(null);
      } else {
        const h = getHit(e);
        setHov(h?.id ?? null);
        ref.current.style.cursor = h ? "pointer" : "grab";
        if (h) {
          const rect = ref.current.getBoundingClientRect();
          setTooltip({
            c: h,
            x: e.clientX - rect.left,
            y: e.clientY - rect.top,
          });
        } else setTooltip(null);
      }
    },
    [getHit],
  );
  const onMU = useCallback(
    (e) => {
      if (!isDragging) {
        const h = getHit(e);
        if (h) onNodeClick(h.id);
      }
      dragRef.current = null;
      setIsDragging(false);
    },
    [isDragging, getHit, onNodeClick],
  );

  return (
    <div style={{ position: "relative", width: "100%", height: "100%" }}>
      <canvas
        ref={ref}
        style={{
          width: "100%",
          height: "100%",
          display: "block",
          cursor: "grab",
        }}
        onMouseDown={onMD}
        onMouseMove={onMM}
        onMouseUp={onMU}
        onMouseLeave={() => {
          dragRef.current = null;
          setHov(null);
          setTooltip(null);
        }}
      />
      {tooltip && !isDragging && (
        <div
          style={{
            position: "absolute",
            left: Math.min(
              tooltip.x + 14,
              (ref.current?.offsetWidth || 400) - 170,
            ),
            top: Math.max(8, tooltip.y - 54),
            pointerEvents: "none",
            zIndex: 50,
            background: "#FFFFFF",
            border: "1px solid #E4E4E7",
            borderRadius: 9,
            padding: "9px 13px",
            boxShadow: "0 2px 8px rgba(0,0,0,0.06),0 8px 24px rgba(0,0,0,0.09)",
            minWidth: 140,
          }}
        >
          <div style={{ fontSize: 12, fontWeight: 700, color: "#18181B" }}>
            {tooltip.c.name}
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              marginTop: 3,
            }}
          >
            <div style={{ fontSize: 11, fontWeight: 600, color: "#0D9488" }}>
              {tooltip.c.similarity}% similar
            </div>
            <div
              style={{
                fontSize: 10,
                color: "#71717A",
                fontFamily: "'DM Mono',monospace",
              }}
            >
              CID {tooltip.c.cid}
            </div>
          </div>
          <div style={{ fontSize: 10, color: "#71717A", marginTop: 2 }}>
            {tooltip.c.olfactoryCat}
          </div>
        </div>
      )}
      <div
        style={{
          position: "absolute",
          bottom: 10,
          right: 12,
          fontSize: 9.5,
          color: "#A1A1AA",
          fontStyle: "italic",
          display: "flex",
          alignItems: "center",
          gap: 4,
          pointerEvents: "none",
        }}
      >
        <svg
          width="10"
          height="10"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          style={{ opacity: 0.6 }}
        >
          <circle cx="12" cy="12" r="10" />
          <path d="M12 8v8M8 12h8" />
        </svg>
        Drag to rotate
      </div>
    </div>
  );
}

/* ── ODOR PALETTE PANEL ──────────────────────────────────────────── */
/*
  NEW Interaction model:
  - ▶ Arrow icon (right side)  → expand / collapse children (independent of lock)
  - Click row body             → LOCK / unlock color on canvas (persistent highlight)
  - Hover row (no lock)        → preview color temporarily
  - Mouse leave panel (no lock)→ canvas resets
  - When locked: hovering other rows previews over the lock; mouse leave restores lock
  - Locked node shows a 📌 pin indicator and highlighted row
*/
function OdorPalettePanel({ onClose, onHoverNode }) {
  const [expanded, setExpanded] = useState({});
  const [lockedNode, setLockedNode] = useState(null); // persistent locked color

  const toggle = useCallback((e, id) => {
    e.stopPropagation();
    setExpanded((p) => ({ ...p, [id]: !p[id] }));
  }, []);

  const handleRowClick = useCallback(
    (node, level, parentId) => {
      const nodeWithLevel = {
        ...node,
        _level: level,
        _parentSecondary: parentId || null,
      };
      if (lockedNode && lockedNode.id === node.id) {
        setLockedNode(null);
        onHoverNode(null);
      } else {
        setLockedNode(nodeWithLevel);
        onHoverNode(nodeWithLevel);
      }
    },
    [lockedNode, onHoverNode],
  );

  const handleMouseEnter = useCallback(
    (node, level, parentId) => {
      onHoverNode({
        ...node,
        _level: level,
        _parentSecondary: parentId || null,
      });
    },
    [onHoverNode],
  );

  const handleMouseLeave = useCallback(() => {
    // restore lock if any, else clear
    onHoverNode(lockedNode || null);
  }, [lockedNode, onHoverNode]);

  const handlePanelMouseLeave = useCallback(() => {
    onHoverNode(lockedNode || null);
  }, [lockedNode, onHoverNode]);

  const LEVEL_BADGE = {
    primary: { label: "P", bg: "#7C6FCD", color: "#fff" },
    secondary: { label: "S", bg: "#4A9B8A22", color: "#4A9B8A" },
    tertiary: { label: "T", bg: "#B0804022", color: "#B08040" },
  };

  const renderNodes = (nodes, level, indent, parentId = null) =>
    nodes.map((node) => {
      const hasChildren = node.children && node.children.length > 0;
      const isOpen = expanded[node.id];
      const badge = LEVEL_BADGE[level];
      const isPrimary = level === "primary";
      const isLocked = lockedNode?.id === node.id;

      return (
        <div key={node.id}>
          <div
            onMouseEnter={() => handleMouseEnter(node, level, parentId)}
            onMouseLeave={handleMouseLeave}
            onClick={() => handleRowClick(node, level, parentId)}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              padding: `${isPrimary ? 8 : 5}px 8px ${isPrimary ? 8 : 5}px ${isPrimary ? 10 : 8 + indent * 10}px`,
              borderRadius: 8,
              cursor: "pointer",
              transition: "background .15s, box-shadow .2s",
              background: isLocked
                ? `linear-gradient(90deg, ${node.color}18, ${node.color}08)`
                : "transparent",
              boxShadow: isLocked ? `inset 2px 0 0 ${node.color}` : "none",
              position: "relative",
            }}
            onMouseOver={(e) => {
              if (!isLocked)
                e.currentTarget.style.background = node.color + "14";
            }}
            onMouseOut={(e) => {
              if (!isLocked) e.currentTarget.style.background = "transparent";
            }}
          >
            {/* indent guide */}
            {indent > 0 && (
              <div
                style={{
                  position: "absolute",
                  left: indent * 10 + 2,
                  top: 0,
                  bottom: 0,
                  width: 1,
                  background: "#E4E4E7",
                  pointerEvents: "none",
                }}
              />
            )}

            {/* color dot with glow when locked */}
            <div
              style={{
                width: isPrimary ? 11 : 8,
                height: isPrimary ? 11 : 8,
                borderRadius: "50%",
                background: node.color,
                flexShrink: 0,
                boxShadow: isLocked
                  ? `0 0 0 3px ${node.color}30, 0 0 8px ${node.color}50`
                  : "none",
                transition: "box-shadow .25s",
              }}
            />

            {/* badge */}
            <span
              style={{
                fontSize: 7.5,
                fontWeight: 700,
                letterSpacing: "0.05em",
                color: badge.color,
                background: badge.bg,
                borderRadius: 3,
                padding: "1px 4px",
                flexShrink: 0,
              }}
            >
              {badge.label}
            </span>

            {/* label */}
            <span
              style={{
                fontSize: isPrimary ? 12 : level === "secondary" ? 11 : 10.5,
                fontWeight: isLocked ? 700 : isPrimary ? 600 : 400,
                color: isLocked
                  ? node.color
                  : isPrimary
                    ? "#18181B"
                    : "#3F3F46",
                flex: 1,
                userSelect: "none",
                lineHeight: 1.3,
              }}
            >
              {node.label}
            </span>

            {/* pin icon when locked */}
            {isLocked && (
              <span
                style={{
                  fontSize: 9,
                  color: node.color,
                  fontWeight: 700,
                  letterSpacing: "0.02em",
                  flexShrink: 0,
                  marginRight: hasChildren ? 4 : 0,
                }}
              >
                ●
              </span>
            )}

            {/* expand/collapse arrow — large hit area */}
            {hasChildren && (
              <div
                onClick={(e) => toggle(e, node.id)}
                style={{
                  width: 32,
                  height: 32,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  borderRadius: 6,
                  flexShrink: 0,
                  cursor: "pointer",
                  transition: "background .1s",
                  margin: "-4px -2px -4px 0",
                }}
                onMouseOver={(e) => {
                  e.stopPropagation();
                  e.currentTarget.style.background = node.color + "22";
                }}
                onMouseOut={(e) => {
                  e.currentTarget.style.background = "transparent";
                }}
                title={isOpen ? "Collapse" : "Expand"}
              >
                <svg
                  width="13"
                  height="13"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke={isOpen ? "#71717A" : "#A1A1AA"}
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  style={{
                    transform: isOpen ? "rotate(180deg)" : "none",
                    transition: "transform .2s",
                  }}
                >
                  <path d="M6 9l6 6 6-6" />
                </svg>
              </div>
            )}
          </div>

          {/* children */}
          {hasChildren && isOpen && (
            <div style={{ position: "relative" }}>
              {renderNodes(
                node.children,
                level === "primary" ? "secondary" : "tertiary",
                indent + 1,
                level === "secondary" ? node.id : parentId,
              )}
            </div>
          )}
        </div>
      );
    });

  return (
    <div
      style={{
        width: 260,
        flexShrink: 0,
        borderLeft: "1px solid #E4E4E7",
        background: "#FDFDFE",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
        animation: "fadeIn .18s ease",
      }}
      onMouseLeave={handlePanelMouseLeave}
    >
      {/* header */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "11px 14px 10px",
          borderBottom: "1px solid #E4E4E7",
          flexShrink: 0,
        }}
      >
        <div>
          <div
            style={{
              fontSize: 11,
              fontWeight: 700,
              color: "#18181B",
              letterSpacing: "-0.01em",
            }}
          >
            Odor Classification
          </div>
          <div style={{ fontSize: 9.5, color: "#71717A", marginTop: 1 }}>
            {lockedNode ? (
              <span style={{ color: lockedNode.color, fontWeight: 600 }}>
                ● Locked: {lockedNode.label}
              </span>
            ) : (
              "Hover to preview · Click to lock color"
            )}
          </div>
        </div>
        <div style={{ display: "flex", gap: 4, alignItems: "center" }}>
          {lockedNode && (
            <button
              onClick={() => {
                setLockedNode(null);
                onHoverNode(null);
              }}
              style={{
                fontSize: 9,
                padding: "2px 7px",
                border: `1px solid ${lockedNode.color}55`,
                borderRadius: 4,
                background: lockedNode.color + "18",
                color: lockedNode.color,
                cursor: "pointer",
                fontWeight: 600,
              }}
            >
              Clear
            </button>
          )}
          <button
            onClick={onClose}
            style={{
              width: 24,
              height: 24,
              border: "none",
              background: "transparent",
              cursor: "pointer",
              color: "#A1A1AA",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              borderRadius: 5,
            }}
          >
            <svg
              width="12"
              height="12"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
            >
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>

      {/* legend */}
      <div
        style={{
          display: "flex",
          gap: 10,
          padding: "6px 12px",
          borderBottom: "1px solid #E4E4E7",
          flexShrink: 0,
        }}
      >
        {[
          ["P", "Primary", "#7C6FCD", "#fff"],
          ["S", "Secondary", "#4A9B8A22", "#4A9B8A"],
          ["T", "Tertiary", "#B0804022", "#B08040"],
        ].map(([b, l, bg, col]) => (
          <div
            key={b}
            style={{ display: "flex", alignItems: "center", gap: 4 }}
          >
            <span
              style={{
                fontSize: 7.5,
                fontWeight: 700,
                color: col,
                background: bg,
                borderRadius: 3,
                padding: "1px 4px",
                letterSpacing: "0.04em",
              }}
            >
              {b}
            </span>
            <span style={{ fontSize: 9.5, color: "#71717A" }}>{l}</span>
          </div>
        ))}
      </div>

      {/* tree */}
      <div style={{ flex: 1, overflowY: "auto", padding: "6px 4px 16px" }}>
        {renderNodes(ODOR_TREE, "primary", 0)}
      </div>
    </div>
  );
}

/* ── LOADING OVERLAY ─────────────────────────────────────────────── */
function LoadingOverlay({ smiles, onCancel, onRetry }) {
  const [step, setStep] = useState(0),
    [progress, setProgress] = useState(0),
    [error, setError] = useState(null);
  const steps = [
    "Parsing molecular structure",
    "Computing structural features",
    "Matching odor profiles",
    "Ranking results by similarity",
  ];
  useEffect(() => {
    let cancelled = false;
    steps.forEach((_, i) =>
      setTimeout(
        () => {
          if (!cancelled) setStep(i + 1);
        },
        350 + i * 320,
      ),
    );
    let p = 0;
    const iv = setInterval(() => {
      if (cancelled) return;
      p += 1.4;
      setProgress(Math.min(p, 92));
      if (p >= 92) clearInterval(iv);
    }, 20);
    const to = setTimeout(() => {
      if (!cancelled) setError("timeout");
    }, 15000);
    return () => {
      cancelled = true;
      clearInterval(iv);
      clearTimeout(to);
    };
  }, []);
  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "#FAFAFA",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 9999,
        fontFamily: "'DM Sans',sans-serif",
      }}
    >
      <style>{`@keyframes logoFloat{0%,100%{transform:translateY(0) rotate(-2deg)}50%{transform:translateY(-10px) rotate(2deg)}}`}</style>
      <div
        style={{
          animation: error ? "none" : "logoFloat 2.4s ease-in-out infinite",
          marginBottom: 32,
        }}
      >
        <div
          style={{
            width: 88,
            height: 88,
            background: error
              ? "linear-gradient(135deg,#EF4444,#DC2626)"
              : "linear-gradient(135deg,#0D9488 0%,#14B8A6 45%,#0F766E 100%)",
            borderRadius: 24,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            boxShadow: "0 4px 20px rgba(13,148,136,0.25)",
          }}
        >
          <svg
            width="42"
            height="42"
            viewBox="0 0 24 24"
            fill="none"
            stroke="rgba(255,255,255,0.95)"
            strokeWidth="1.6"
            strokeLinecap="round"
          >
            <circle cx="12" cy="12" r="3" />
            <path d="M12 2v4m0 12v4M2 12h4m12 0h4" />
            <path d="m4.93 4.93 2.83 2.83m8.48 8.48 2.83 2.83M19.07 4.93l-2.83 2.83M7.76 16.24l-2.83 2.83" />
          </svg>
        </div>
      </div>
      <h2
        style={{
          fontSize: 26,
          fontWeight: 700,
          color: error ? "#991B1B" : "#18181B",
          letterSpacing: "-0.04em",
          marginBottom: 8,
        }}
      >
        {error ? "Request timed out" : "Analyzing Molecular Structure"}
      </h2>
      <p
        style={{
          fontSize: 14,
          color: "#71717A",
          marginBottom: 32,
          maxWidth: 420,
          textAlign: "center",
        }}
      >
        {error
          ? "Connection timed out. Please try again."
          : "Processing your query and finding similar odor compounds..."}
      </p>
      <div
        style={{
          background: "#FFFFFF",
          border: "1px solid #E4E4E7",
          borderRadius: 12,
          padding: "12px 24px",
          marginBottom: 32,
          width: 480,
          textAlign: "center",
        }}
      >
        <div
          style={{
            fontSize: 11,
            color: "#A1A1AA",
            marginBottom: 5,
            fontWeight: 500,
          }}
        >
          Searching for:
        </div>
        <div
          style={{
            fontFamily: "'DM Mono',monospace",
            fontSize: 13,
            color: "#3F3F46",
            wordBreak: "break-all",
          }}
        >
          {smiles || "OC(CCC=C(C)C)(C=C)C"}
        </div>
      </div>
      <div
        style={{
          width: 480,
          display: "flex",
          flexDirection: "column",
          gap: 0,
          marginBottom: 28,
        }}
      >
        {steps.map((label, i) => {
          const done = !error && step > i,
            active = !error && step === i;
          return (
            <div
              key={label}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "12px 0",
                borderBottom:
                  i < steps.length - 1 ? "1px solid #F4F4F5" : "none",
                opacity: step < i ? 0.35 : 1,
                transition: "opacity .3s",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                {done ? (
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#0D9488"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                  >
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                ) : (
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke={active ? "#0D9488" : "#D1D5DB"}
                    strokeWidth="1.8"
                    strokeLinecap="round"
                  >
                    <circle cx="12" cy="12" r="3" />
                    <path d="M12 2v4m0 12v4M2 12h4m12 0h4" />
                  </svg>
                )}
                <span
                  style={{
                    fontSize: 13.5,
                    fontWeight: done ? 500 : 400,
                    color: done ? "#18181B" : step < i ? "#A1A1AA" : "#3F3F46",
                  }}
                >
                  {label}
                </span>
              </div>
              <div
                style={{
                  width: 9,
                  height: 9,
                  borderRadius: "50%",
                  background: done
                    ? "#0D9488"
                    : step < i
                      ? "#E4E4E7"
                      : "#14B8A6",
                  transition: "background .3s",
                  boxShadow: done ? "0 0 0 3px #CCFBF1" : "none",
                }}
              />
            </div>
          );
        })}
      </div>
      {error ? (
        <div style={{ width: 480, display: "flex", gap: 10 }}>
          <button
            onClick={onRetry}
            style={{
              flex: 1,
              background: "#0D9488",
              color: "#fff",
              border: "none",
              borderRadius: 9,
              padding: "11px",
              fontSize: 13.5,
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            Retry
          </button>
          <button
            onClick={onCancel}
            style={{
              flex: 1,
              background: "#FFFFFF",
              color: "#3F3F46",
              border: "1px solid #E4E4E7",
              borderRadius: 9,
              padding: "11px",
              fontSize: 13.5,
              fontWeight: 500,
              cursor: "pointer",
            }}
          >
            Cancel
          </button>
        </div>
      ) : (
        <div style={{ width: 480 }}>
          <div
            style={{
              height: 4,
              background: "#E4E4E7",
              borderRadius: 4,
              overflow: "hidden",
              marginBottom: 12,
            }}
          >
            <div
              style={{
                height: "100%",
                borderRadius: 4,
                background: "linear-gradient(90deg,#0D9488,#14B8A6)",
                width: `${progress}%`,
                transition: "width .04s linear",
              }}
            />
          </div>
          <div style={{ textAlign: "center" }}>
            <button
              onClick={onCancel}
              style={{
                background: "none",
                border: "none",
                cursor: "pointer",
                fontSize: 12,
                color: "#A1A1AA",
                textDecoration: "underline",
              }}
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ── HOME PAGE ───────────────────────────────────────────────────── */
function HomePage({ onSearch }) {
  const [smiles, setSmiles] = useState(""),
    [searchMode, setSearchMode] = useState("smiles"),
    [file, setFile] = useState(null),
    [dragging, setDrag] = useState(false),
    [loading, setLoading] = useState(false),
    [focused, setFocused] = useState(false),
    [inputError, setInputError] = useState(""),
    [touched, setTouched] = useState(false),
    [toast, setToast] = useState(null);
  const canvasRef = useRef(null),
    rafRef = useRef(null),
    loadingRef = useRef(false);
  const handleSmilesChange = (e) => {
    const v = e.target.value;
    setSmiles(v);
    if (searchMode === "iupac") {
      setInputError("");
      return;
    }
    if (touched && v.trim()) {
      const { ok, msg } = validateSmiles(v);
      setInputError(ok ? "" : msg);
    } else if (touched && !v.trim() && !file)
      setInputError("Please enter a SMILES string or upload a file.");
    else setInputError("");
  };
  const handleFile = (f) => {
    if (!f) return;
    if (f.size > 2 * 1024 * 1024) {
      setToast({ msg: "File too large (max 2 MB).", type: "warning" });
      return;
    }
    const ext = f.name.split(".").pop().toLowerCase();
    if (!["mol", "sdf"].includes(ext)) {
      setToast({ msg: `Unsupported format (.${ext}).`, type: "error" });
      return;
    }
    const r = new FileReader();
    r.onload = (ev) => {
      if (!ev.target.result || ev.target.result.trim().length < 10) {
        setToast({ msg: "File appears empty or corrupted.", type: "error" });
        setFile(null);
      } else {
        setFile({ name: f.name });
        setInputError("");
      }
    };
    r.onerror = () => setToast({ msg: "Failed to read file.", type: "error" });
    r.readAsText(f);
  };
  const go = () => {
    setTouched(true);
    if (!smiles.trim() && !file) {
      setInputError(
        `Please enter a ${searchMode === "smiles" ? "SMILES string" : "IUPAC name"} or upload a file.`,
      );
      return;
    }
    if (smiles.trim() && !file && searchMode === "smiles") {
      const { ok, msg } = validateSmiles(smiles);
      if (!ok) {
        setInputError(msg);
        return;
      }
    }
    if (smiles.trim() && !file && searchMode === "iupac") {
      if (smiles.trim().length < 2) {
        setInputError("Please enter a valid IUPAC name.");
        return;
      }
    }
    setInputError("");
    loadingRef.current = true;
    setLoading(true);
    setTimeout(() => {
      if (!loadingRef.current) return;
      setLoading(false);
      onSearch(smiles || "OC(CCC=C(C)C)(C=C)C");
    }, 1500);
  };
  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    const resize = () => {
      c.width = c.offsetWidth * devicePixelRatio;
      c.height = c.offsetHeight * devicePixelRatio;
      ctx.scale(devicePixelRatio, devicePixelRatio);
    };
    resize();
    window.addEventListener("resize", resize);
    const pts = Array.from({ length: 48 }, () => ({
      x: Math.random(),
      y: Math.random(),
      vx: (Math.random() - 0.5) * 0.00009,
      vy: (Math.random() - 0.5) * 0.00009,
      r: Math.random() * 1.1 + 0.25,
      a: Math.random() * 0.1 + 0.025,
    }));
    const drawBlob = (cx, cy, rx, ry, seed, t, grad) => {
      const n = 90;
      ctx.beginPath();
      for (let i = 0; i <= n; i++) {
        const angle = (i / n) * Math.PI * 2,
          noise =
            Math.sin(angle * 3 + seed + t * 0.38) * 0.22 +
            Math.cos(angle * 2 + seed * 1.4 + t * 0.24) * 0.14 +
            Math.sin(angle * 5 + seed * 0.6 + t * 0.55) * 0.07,
          r = 1 + noise;
        ctx.lineTo(
          cx + Math.cos(angle) * rx * r,
          cy + Math.sin(angle) * ry * r,
        );
      }
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();
    };
    let t = 0;
    const draw = () => {
      const W = c.offsetWidth,
        H = c.offsetHeight;
      ctx.clearRect(0, 0, W, H);
      [
        [
          W * 0.15,
          H * 0.2,
          W * 0.38,
          H * 0.48,
          0.4,
          "rgba(80,195,178,0.52)",
          "rgba(50,165,152,0)",
        ],
        [
          W * 0.82,
          H * 0.38,
          W * 0.32,
          H * 0.4,
          2.1,
          "rgba(110,210,168,0.46)",
          "rgba(72,180,138,0)",
        ],
        [
          W * 0.72,
          H * 0.8,
          W * 0.28,
          H * 0.34,
          3.7,
          "rgba(85,178,228,0.40)",
          "rgba(55,148,202,0)",
        ],
        [
          W * 0.18,
          H * 0.76,
          W * 0.26,
          H * 0.32,
          5,
          "rgba(130,218,152,0.42)",
          "rgba(95,188,122,0)",
        ],
      ].forEach(([cx, cy, rx, ry, seed, c1, c2]) => {
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(rx, ry));
        g.addColorStop(0, c1);
        g.addColorStop(1, c2);
        drawBlob(cx, cy, rx, ry, seed, t, g);
      });
      ctx.globalCompositeOperation = "multiply";
      for (let i = 0; i < pts.length; i++)
        for (let j = i + 1; j < pts.length; j++) {
          const dx = (pts[i].x - pts[j].x) * W,
            dy = (pts[i].y - pts[j].y) * H,
            d = Math.sqrt(dx * dx + dy * dy);
          if (d < 100) {
            ctx.beginPath();
            ctx.moveTo(pts[i].x * W, pts[i].y * H);
            ctx.lineTo(pts[j].x * W, pts[j].y * H);
            ctx.strokeStyle = `rgba(60,155,140,${0.04 * (1 - d / 100)})`;
            ctx.lineWidth = 0.5;
            ctx.stroke();
          }
        }
      pts.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0) p.x = 1;
        if (p.x > 1) p.x = 0;
        if (p.y < 0) p.y = 1;
        if (p.y > 1) p.y = 0;
        ctx.beginPath();
        ctx.arc(p.x * W, p.y * H, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(70,160,148,${p.a * 0.8})`;
        ctx.fill();
      });
      ctx.globalCompositeOperation = "source-over";
      t += 0.008;
      rafRef.current = requestAnimationFrame(draw);
    };
    rafRef.current = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(rafRef.current);
      window.removeEventListener("resize", resize);
    };
  }, []);
  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#F7F7F8",
        fontFamily: "'DM Sans',sans-serif",
        color: "#18181B",
        position: "relative",
        overflow: "hidden",
      }}
    >
      <style>{`@import url('${FONTS}');@import url('https://fonts.googleapis.com/css2?family=Syne:wght@600;700;800&display=swap');*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}@keyframes fadeUp{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:translateY(0)}}@keyframes fadeIn{from{opacity:0}to{opacity:1}}input::placeholder{color:#A1A1AA;font-family:'DM Mono',monospace}.h-input{background:#FFFFFF!important;border:1px solid #E4E4E7!important;color:#18181B!important;transition:border-color .2s,box-shadow .2s!important;font-family:'DM Mono',monospace!important}.h-input:focus{outline:none!important;border-color:#0D9488!important;box-shadow:0 0 0 3px #CCFBF1!important}.h-input.error{border-color:#EF4444!important;box-shadow:0 0 0 3px #FEF2F2!important}.h-btn:hover:not(:disabled){background:#0F766E!important;box-shadow:0 4px 20px rgba(13,148,136,0.30)!important;transform:translateY(-1px)!important}.h-btn:disabled{opacity:.5;cursor:not-allowed!important}.h-tag:hover{background:#F0FDFA!important;border-color:#0D9488!important;color:#0D9488!important}`}</style>
      {toast && (
        <GlobalToast
          message={toast.msg}
          type={toast.type}
          onDismiss={() => setToast(null)}
        />
      )}
      <canvas
        ref={canvasRef}
        style={{
          position: "fixed",
          inset: 0,
          width: "100%",
          height: "100%",
          zIndex: 1,
          pointerEvents: "none",
        }}
      />
      <nav
        style={{
          position: "relative",
          zIndex: 10,
          height: 60,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0 44px",
          borderBottom: "1px solid #E4E4E7",
          background: "rgba(255,255,255,0.95)",
          backdropFilter: "blur(12px)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div
            style={{
              width: 30,
              height: 30,
              background: "#0D9488",
              borderRadius: 8,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#fff"
              strokeWidth="2.2"
              strokeLinecap="round"
            >
              <circle cx="12" cy="12" r="3" />
              <path d="M12 2v4m0 12v4M2 12h4m12 0h4" />
            </svg>
          </div>
          <span
            style={{
              fontSize: 15,
              fontWeight: 700,
              letterSpacing: "-0.04em",
              color: "#18181B",
              fontFamily: "'Syne',sans-serif",
            }}
          >
            Aura
          </span>
          <span style={{ fontSize: 11, color: "#71717A", marginLeft: 2 }}>
            Olfactory Intelligence
          </span>
        </div>
        <a
          href="https://infiniteflavor.zhilingtech.com/3d"
          target="_blank"
          rel="noopener noreferrer"
          style={{
            display: "flex",
            alignItems: "center",
            gap: 7,
            padding: "7px 14px",
            borderRadius: 8,
            border: "1px solid #E4E4E7",
            background: "#FAFAFA",
            textDecoration: "none",
            color: "#3F3F46",
            fontSize: 12.5,
            fontWeight: 500,
            transition: "all .18s",
            cursor: "pointer",
          }}
          onMouseOver={(e) => {
            e.currentTarget.style.borderColor = "#0D9488";
            e.currentTarget.style.background = "#F0FDFA";
            e.currentTarget.style.color = "#0D9488";
          }}
          onMouseOut={(e) => {
            e.currentTarget.style.borderColor = "#E4E4E7";
            e.currentTarget.style.background = "#FAFAFA";
            e.currentTarget.style.color = "#3F3F46";
          }}
        >
          <svg
            width="13"
            height="13"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          >
            <circle cx="12" cy="12" r="10" />
            <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
            <line x1="2" y1="12" x2="22" y2="12" />
          </svg>
          Infinite Flavor Universe
          <svg
            width="10"
            height="10"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            style={{ opacity: 0.5 }}
          >
            <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
            <polyline points="15 3 21 3 21 9" />
            <line x1="10" y1="14" x2="21" y2="3" />
          </svg>
        </a>
      </nav>
      <div
        style={{
          position: "relative",
          zIndex: 10,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          padding: "90px 24px 80px",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            marginBottom: 28,
            animation: "fadeUp .5s ease .05s both",
          }}
        >
          <div
            style={{
              width: 32,
              height: "1px",
              background: "linear-gradient(90deg,transparent,#C4C9D4)",
            }}
          />
          <span
            style={{
              fontSize: 11,
              fontWeight: 600,
              letterSpacing: "0.22em",
              color: "#71717A",
              textTransform: "uppercase",
            }}
          >
            Olfactory Embedding Engine
          </span>
          <div
            style={{
              width: 32,
              height: "1px",
              background: "linear-gradient(90deg,#C4C9D4,transparent)",
            }}
          />
        </div>
        <h1
          style={{
            fontFamily: "'DM Sans',sans-serif",
            fontSize: "clamp(48px,6.5vw,88px)",
            fontWeight: 800,
            letterSpacing: "-0.035em",
            textAlign: "center",
            lineHeight: 1.0,
            marginBottom: 24,
            animation: "fadeUp .6s ease .1s both",
          }}
        >
          <span style={{ color: "#18181B", display: "block" }}>
            Find compounds
          </span>
          <span
            style={{
              background:
                "linear-gradient(110deg,#0e9e85 0%,#22c9a0 38%,#4fd4c4 70%,#74dde8 100%)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              display: "block",
            }}
          >
            by how they smell
          </span>
        </h1>
        <p
          style={{
            fontSize: 15.5,
            color: "#71717A",
            textAlign: "center",
            maxWidth: 420,
            lineHeight: 1.75,
            marginBottom: 52,
            animation: "fadeUp .6s ease .18s both",
          }}
        >
          Encode any molecule into olfactory embedding space and surface its
          nearest chemical neighbors — ranked by scent.
        </p>
        <div
          style={{
            width: "100%",
            maxWidth: 500,
            animation: "fadeUp .6s ease .26s both",
          }}
        >
          {/* Label row with inline tabs on the right */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: 8,
            }}
          >
            <label
              style={{
                fontSize: 10.5,
                fontWeight: 600,
                letterSpacing: "0.15em",
                color: "#71717A",
                textTransform: "uppercase",
              }}
            >
              {searchMode === "smiles" ? "SMILES String" : "IUPAC Name"}
            </label>
            <div
              style={{
                display: "flex",
                background: "#EFEFEF",
                borderRadius: 6,
                padding: 2,
                gap: 1,
              }}
            >
              {[
                ["smiles", "SMILES"],
                ["iupac", "IUPAC"],
              ].map(([mode, label]) => (
                <button
                  key={mode}
                  onClick={() => {
                    setSearchMode(mode);
                    setSmiles("");
                    setInputError("");
                  }}
                  style={{
                    padding: "3px 10px",
                    fontSize: 10.5,
                    fontWeight: searchMode === mode ? 600 : 400,
                    color: searchMode === mode ? "#18181B" : "#71717A",
                    background: searchMode === mode ? "#FFFFFF" : "transparent",
                    border: "none",
                    borderRadius: 4,
                    cursor: "pointer",
                    transition: "all .15s",
                    boxShadow:
                      searchMode === mode
                        ? "0 1px 3px rgba(0,0,0,0.08)"
                        : "none",
                    letterSpacing: "0.01em",
                    whiteSpace: "nowrap",
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          <div
            style={{ position: "relative", marginBottom: inputError ? 4 : 8 }}
          >
            <input
              className={`h-input${inputError ? " error" : ""}`}
              value={smiles}
              onChange={handleSmilesChange}
              onKeyDown={(e) => e.key === "Enter" && go()}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              placeholder={
                searchMode === "smiles"
                  ? "e.g. OC(CCC=C(C)C)(C=C)C"
                  : "e.g. 3,7-dimethylocta-1,6-dien-3-ol"
              }
              style={{
                width: "100%",
                borderRadius: 10,
                padding: "13px 48px 13px 16px",
                fontSize: 12.5,
              }}
            />
            <div
              onClick={go}
              style={{
                position: "absolute",
                right: 10,
                top: "50%",
                transform: "translateY(-50%)",
                width: 30,
                height: 30,
                borderRadius: 7,
                background: smiles || focused ? "#0D9488" : "#F4F4F5",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
                transition: "background .2s",
                border: `1px solid ${smiles || focused ? "#0D9488" : "#E4E4E7"}`,
              }}
            >
              <svg
                width="13"
                height="13"
                viewBox="0 0 24 24"
                fill="none"
                stroke={smiles || focused ? "#fff" : "#71717A"}
                strokeWidth="2.3"
                strokeLinecap="round"
              >
                <circle cx="11" cy="11" r="7" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
            </div>
          </div>
          {inputError && (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 5,
                marginBottom: 8,
              }}
            >
              <svg
                width="12"
                height="12"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#EF4444"
                strokeWidth="2.5"
                strokeLinecap="round"
                style={{ flexShrink: 0 }}
              >
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="8" x2="12" y2="12" />
                <line x1="12" y1="16" x2="12.01" y2="16" />
              </svg>
              <span
                style={{ fontSize: 11.5, color: "#EF4444", fontWeight: 500 }}
              >
                {inputError}
              </span>
            </div>
          )}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
              margin: "12px 0",
            }}
          >
            <div style={{ flex: 1, height: "1px", background: "#E4E4E7" }} />
            <span
              style={{
                fontSize: 10.5,
                letterSpacing: "0.1em",
                color: "#A1A1AA",
              }}
            >
              OR
            </span>
            <div style={{ flex: 1, height: "1px", background: "#E4E4E7" }} />
          </div>
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDrag(true);
            }}
            onDragLeave={() => setDrag(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDrag(false);
              handleFile(e.dataTransfer.files[0]);
            }}
            onClick={() => document.getElementById("fi").click()}
            style={{
              borderRadius: 10,
              padding: "20px 18px",
              textAlign: "center",
              marginBottom: 14,
              border: `1.5px dashed ${dragging ? "#0D9488" : "#D1D5DB"}`,
              background: dragging ? "#F0FDFA" : "#FFFFFF",
              cursor: "pointer",
              transition: "all .2s",
            }}
          >
            <input
              id="fi"
              type="file"
              accept=".mol,.sdf"
              style={{ display: "none" }}
              onChange={(e) => handleFile(e.target.files[0])}
            />
            {file ? (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 7,
                }}
              >
                <svg
                  width="13"
                  height="13"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#0D9488"
                  strokeWidth="2"
                  strokeLinecap="round"
                >
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <polyline points="14 2 14 8 20 8" />
                </svg>
                <span
                  style={{ fontSize: 13, color: "#18181B", fontWeight: 500 }}
                >
                  {file.name}
                </span>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setFile(null);
                  }}
                  style={{
                    background: "none",
                    border: "none",
                    cursor: "pointer",
                    color: "#A1A1AA",
                    padding: 0,
                    marginLeft: 4,
                  }}
                >
                  ×
                </button>
              </div>
            ) : (
              <>
                <svg
                  style={{
                    width: 17,
                    height: 17,
                    color: "#A1A1AA",
                    margin: "0 auto 8px",
                    display: "block",
                  }}
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                >
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                  <polyline points="17 8 12 3 7 8" />
                  <line x1="12" y1="3" x2="12" y2="15" />
                </svg>
                <div style={{ fontSize: 13, color: "#3F3F46" }}>
                  Upload <strong>.mol</strong> or <strong>.sdf</strong>{" "}
                  <span style={{ color: "#0D9488" }}>· browse</span>
                </div>
                <div style={{ fontSize: 11, color: "#A1A1AA", marginTop: 4 }}>
                  Max 2 MB
                </div>
              </>
            )}
          </div>
          <button
            className="h-btn"
            onClick={go}
            disabled={loading}
            style={{
              width: "100%",
              background: "#0D9488",
              color: "#fff",
              border: "none",
              borderRadius: 10,
              padding: "13px",
              fontSize: 14,
              fontWeight: 700,
              cursor: "pointer",
              letterSpacing: "-0.01em",
              marginBottom: 20,
              boxShadow: "0 2px 8px rgba(13,148,136,0.25)",
              transition: "all .22s",
            }}
          >
            {loading ? "Analyzing…" : "Search by Odor Similarity"}
          </button>
          {HISTORY.length > 0 && (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 6,
                flexWrap: "wrap",
              }}
            >
              <span
                style={{
                  fontSize: 10.5,
                  color: "#71717A",
                  display: "flex",
                  alignItems: "center",
                  gap: 4,
                  marginRight: 2,
                  letterSpacing: "0.04em",
                }}
              >
                <svg
                  width="10"
                  height="10"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                >
                  <circle cx="12" cy="12" r="10" />
                  <polyline points="12 6 12 12 16 14" />
                </svg>
                Recent
              </span>
              {HISTORY.map((h) => (
                <span
                  key={h}
                  className="h-tag"
                  onClick={() => {
                    setSmiles(h);
                    setInputError("");
                  }}
                  style={{
                    fontSize: 10.5,
                    background: "#F4F4F5",
                    border: "1px solid #E4E4E7",
                    borderRadius: 6,
                    padding: "3px 10px",
                    color: "#3F3F46",
                    cursor: "pointer",
                    fontFamily: "'DM Mono',monospace",
                    transition: "all .15s",
                  }}
                >
                  {h.length > 24 ? h.slice(0, 24) + "…" : h}
                </span>
              ))}
            </div>
          )}
        </div>
        <div
          style={{
            display: "flex",
            marginTop: 76,
            paddingTop: 32,
            borderTop: "1px solid #E4E4E7",
            width: "100%",
            maxWidth: 500,
          }}
        >
          {[
            ["2.4M+", "Compounds indexed", 0],
            ["98.2%", "Top-10 accuracy", 1],
            ["< 300ms", "P95 latency", 2],
          ].map(([v, l, i]) => (
            <div
              key={l}
              style={{
                flex: 1,
                textAlign: "center",
                borderRight: i < 2 ? "1px solid #E4E4E7" : "none",
              }}
            >
              <div
                style={{
                  fontSize: 19,
                  fontWeight: 800,
                  color: "#18181B",
                  letterSpacing: "-0.04em",
                  fontFamily: "'Syne',sans-serif",
                }}
              >
                {v}
              </div>
              <div style={{ fontSize: 11, color: "#71717A", marginTop: 4 }}>
                {l}
              </div>
            </div>
          ))}
        </div>
      </div>
      {loading && (
        <LoadingOverlay
          smiles={smiles}
          onCancel={() => {
            loadingRef.current = false;
            setLoading(false);
          }}
          onRetry={() => {
            loadingRef.current = true;
            setLoading(true);
            setTimeout(() => {
              if (!loadingRef.current) return;
              setLoading(false);
              onSearch(smiles || "OC(CCC=C(C)C)(C=C)C");
            }, 1500);
          }}
        />
      )}
    </div>
  );
}

/* ── TARGET STRUCTURE CARD ───────────────────────────────────────── */
function TargetStructureCard({ activeConf, T }) {
  return (
    <div
      style={{
        background: T.surface,
        border: `1px solid ${T.border}`,
        borderRadius: T.r,
        overflow: "hidden",
        boxShadow: "0 1px 2px rgba(0,0,0,0.04)",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0 16px",
          height: 38,
          borderBottom: `1px solid ${T.border}`,
        }}
      >
        <span
          style={{
            fontSize: 9.5,
            fontWeight: 700,
            letterSpacing: "0.1em",
            color: "#71717A",
            textTransform: "uppercase",
          }}
        >
          Structure
        </span>
        <span
          style={{
            fontSize: 9.5,
            color: "#A1A1AA",
            fontFamily: "'DM Mono',monospace",
          }}
        >
          {activeConf.label}
        </span>
      </div>
      <div style={{ position: "relative", background: "#F8F9FA" }}>
        <div style={{ height: 200 }}>
          <Mol3D />
        </div>
        <div
          style={{
            position: "absolute",
            top: 8,
            left: 10,
            background: "rgba(13,148,136,0.1)",
            border: "1px solid rgba(13,148,136,0.2)",
            borderRadius: 4,
            padding: "1px 7px",
            fontSize: 9,
            fontWeight: 700,
            color: "#0D9488",
            letterSpacing: "0.06em",
          }}
        >
          3D
        </div>
        <div
          style={{
            position: "absolute",
            bottom: 8,
            left: 10,
            fontSize: 9,
            color: "#A1A1AA",
            fontFamily: "'DM Mono',monospace",
            display: "flex",
            alignItems: "center",
            gap: 4,
            pointerEvents: "none",
          }}
        >
          <svg
            width="9"
            height="9"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          >
            <path d="M12 2L2 7l10 5 10-5-10-5z" />
            <path d="M2 17l10 5 10-5M2 12l10 5 10-5" />
          </svg>
          Drag to rotate
        </div>
      </div>
      <div style={{ height: 1, background: T.border }} />
      <div style={{ position: "relative" }}>
        <div
          style={{
            position: "absolute",
            top: 8,
            left: 10,
            zIndex: 1,
            background: "#F4F4F5",
            border: "1px solid #E4E4E7",
            borderRadius: 4,
            padding: "1px 7px",
            fontSize: 9,
            fontWeight: 700,
            color: "#71717A",
            letterSpacing: "0.06em",
          }}
        >
          2D
        </div>
        <div style={{ height: 130, background: "#FFFFFF" }}>
          <Mol2D />
        </div>
      </div>
    </div>
  );
}

/* ── RESULTS PAGE ────────────────────────────────────────────────── */
function ResultsPage({ query, onBack }) {
  const [hlId, setHlId] = useState(null),
    [flashId, setFlashId] = useState(null),
    [modal3D, setModal3D] = useState(null),
    [paletteOpen, setPaletteOpen] = useState(false),
    [hoveredNode, setHoveredNode] = useState(null),
    [sidebarOpen, setSidebarOpen] = useState(true),
    [activeConformerId, setActiveConformerId] = useState(
      TARGET_COMPOUND.conformers[0].id,
    ),
    [gbOnly, setGbOnly] = useState(false);
  const cardRefs = useRef({}),
    embeddingRef = useRef(null);
  const results = COMPOUNDS;
  const filteredResults = gbOnly ? results.filter((c) => c.gb2760) : results;
  const activeConf =
    TARGET_COMPOUND.conformers.find((c) => c.id === activeConformerId) ||
    TARGET_COMPOUND.conformers[0];
  const jump = useCallback((id) => {
    setHlId(id);
    cardRefs.current[id]?.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });
    setTimeout(() => setHlId(null), 2500);
  }, []);
  const handleCardClick = useCallback((id) => {
    embeddingRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
    setFlashId(null);
    setTimeout(() => {
      setFlashId(id);
      setTimeout(() => setFlashId(null), 2200);
    }, 350);
  }, []);
  const T = {
    bg: "#F4F4F5",
    surface: "#FFFFFF",
    border: "#E4E4E7",
    t1: "#18181B",
    t2: "#3F3F46",
    t3: "#71717A",
    t4: "#A1A1AA",
    accent: "#0D9488",
    accentLt: "#CCFBF1",
    r: "10px",
    rSm: "6px",
  };
  const secLabel = {
    fontSize: 9.5,
    fontWeight: 700,
    letterSpacing: "0.1em",
    color: T.t3,
    textTransform: "uppercase",
  };
  const card = (ex = {}) => ({
    background: T.surface,
    border: "1px solid transparent",
    borderRadius: T.r,
    boxShadow: "0 1px 4px rgba(0,0,0,0.07),0 0 0 1px rgba(0,0,0,0.04)",
    overflow: "hidden",
    ...ex,
  });
  const CH = {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    padding: "10px 16px",
    borderBottom: `1px solid ${T.border}`,
    minHeight: 40,
    flexShrink: 0,
  };
  return (
    <div
      style={{
        height: "100vh",
        display: "flex",
        flexDirection: "column",
        background: T.bg,
        fontFamily: "'DM Sans',sans-serif",
        color: T.t1,
        overflow: "hidden",
      }}
    >
      <style>{`@import url('https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,300;0,9..40,400;0,9..40,500;0,9..40,600;0,9..40,700&family=DM+Mono:wght@300;400;500&display=swap');@import url('https://fonts.googleapis.com/css2?family=Syne:wght@600;700;800&display=swap');*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}@keyframes slideUp{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}}@keyframes fadeIn{from{opacity:0}to{opacity:1}}.cpd-row:hover{border-color:rgba(0,0,0,0.08)!important;box-shadow:0 3px 14px rgba(0,0,0,0.08),0 0 0 1px rgba(0,0,0,0.04)!important}.clink:hover{color:#0D9488!important}.clink .ei{opacity:0;transition:opacity .13s}.clink:hover .ei{opacity:1}.mol3d-thumb:hover .mol3d-ol{opacity:1!important}.nsb:hover{background:#F0FDFA!important;border-color:#0D9488!important;color:#0D9488!important}.sbtn:hover{background:rgba(13,148,136,0.06)!important;color:#0D9488!important}.cpd-name-wrap:hover{background:#F0FDFA;color:#0D9488!important}.cpd-name-wrap .cpd-ext{opacity:0;transition:opacity .13s}.cpd-name-wrap:hover .cpd-ext{opacity:1}::-webkit-scrollbar{width:4px;height:4px}::-webkit-scrollbar-track{background:transparent}::-webkit-scrollbar-thumb{background:#D4D4D8;border-radius:2px}`}</style>
      {/* NAV */}
      <nav
        style={{
          background: "rgba(255,255,255,0.97)",
          backdropFilter: "blur(16px)",
          borderBottom: `1px solid ${T.border}`,
          height: 52,
          flexShrink: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0 28px",
          zIndex: 100,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div
            onClick={onBack}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 7,
              cursor: "pointer",
            }}
          >
            <div
              style={{
                width: 26,
                height: 26,
                background: T.accent,
                borderRadius: 7,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <svg
                width="13"
                height="13"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#fff"
                strokeWidth="1.9"
                strokeLinecap="round"
              >
                <circle cx="12" cy="12" r="3" />
                <path d="M12 1v4M12 19v4M4.22 4.22l2.83 2.83M16.95 16.95l2.83 2.83M1 12h4M19 12h4M4.22 19.78l2.83-2.83M16.95 7.05l2.83-2.83" />
              </svg>
            </div>
            <span
              style={{
                fontSize: 15,
                fontWeight: 700,
                color: T.t1,
                letterSpacing: "-0.04em",
                fontFamily: "'Syne',sans-serif",
              }}
            >
              Aura
            </span>
          </div>
          <button
            className="nsb"
            onClick={onBack}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 5,
              background: T.bg,
              border: `1px solid ${T.border}`,
              borderRadius: T.rSm,
              padding: "4px 12px",
              fontSize: 11.5,
              color: T.t2,
              cursor: "pointer",
              fontWeight: 500,
              transition: "all .14s",
            }}
          >
            <svg
              width="10"
              height="10"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
            >
              <path d="M19 12H5m7-7-7 7 7 7" />
            </svg>
            New Search
          </button>
        </div>
        <div
          style={{
            fontFamily: "'DM Mono',monospace",
            fontSize: 11,
            color: T.t2,
            maxWidth: 360,
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
            background: T.bg,
            border: `1px solid ${T.border}`,
            borderRadius: T.rSm,
            padding: "4px 12px",
          }}
        >
          <span style={{ color: T.accent, fontWeight: 600, marginRight: 6 }}>
            query
          </span>
          {query}
        </div>
        <span
          style={{
            fontSize: 11.5,
            borderRadius: T.rSm,
            padding: "3px 12px",
            fontWeight: 700,
            background: T.accentLt,
            color: T.accent,
          }}
        >
          {results.length} results
        </span>
      </nav>
      {/* BODY */}
      <div style={{ flex: 1, overflowY: "auto", minHeight: 0 }}>
        <div style={{ width: "100%", padding: "20px 24px 80px" }}>
          {/* target header */}
          <div
            style={{
              background: T.surface,
              borderRadius: `${T.r} ${T.r} 0 0`,
              boxShadow:
                "0 1px 3px rgba(0,0,0,0.06),0 0 0 1px rgba(0,0,0,0.04)",
              display: "flex",
              alignItems: "center",
              padding: "18px 28px",
            }}
          >
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 6,
                flexShrink: 0,
              }}
            >
              <span
                style={{
                  display: "inline-flex",
                  alignSelf: "flex-start",
                  fontSize: 9,
                  fontWeight: 700,
                  letterSpacing: "0.1em",
                  color: "#fff",
                  textTransform: "uppercase",
                  background: "linear-gradient(135deg,#0D9488,#14B8A6)",
                  borderRadius: 4,
                  padding: "3px 8px",
                }}
              >
                Target Compound
              </span>
              <h1
                className="clink"
                onClick={() =>
                  window.open(
                    `https://pubchem.ncbi.nlm.nih.gov/compound/${TARGET_COMPOUND.cid}`,
                    "_blank",
                  )
                }
                style={{
                  fontSize: 22,
                  fontWeight: 800,
                  letterSpacing: "-0.04em",
                  color: T.t1,
                  fontFamily: "'Syne',sans-serif",
                  lineHeight: 1,
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  margin: 0,
                  cursor: "pointer",
                  transition: "color .13s",
                }}
              >
                {TARGET_COMPOUND.name}
                <svg
                  className="ei"
                  width="12"
                  height="12"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  style={{ flexShrink: 0 }}
                >
                  <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                  <polyline points="15 3 21 3 21 9" />
                  <line x1="10" y1="14" x2="21" y2="3" />
                </svg>
              </h1>
            </div>
            <div
              style={{
                width: 1,
                height: 40,
                background: T.border,
                margin: "0 28px",
                flexShrink: 0,
              }}
            />
            <div
              style={{
                display: "flex",
                alignItems: "center",
                flex: 1,
                minWidth: 0,
              }}
            >
              {[
                ["CID", TARGET_COMPOUND.cid],
                ["Formula", TARGET_COMPOUND.formula],
              ].map(([lbl, val]) => (
                <React.Fragment key={lbl}>
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: 3,
                      paddingRight: 24,
                    }}
                  >
                    <span
                      style={{
                        fontSize: 9,
                        fontWeight: 600,
                        letterSpacing: "0.12em",
                        color: T.t4,
                        textTransform: "uppercase",
                        fontFamily: "'DM Mono',monospace",
                      }}
                    >
                      {lbl}
                    </span>
                    <span
                      style={{
                        fontSize: 13,
                        fontWeight: 500,
                        color: T.t1,
                        fontFamily: "'DM Mono',monospace",
                      }}
                    >
                      {val}
                    </span>
                  </div>
                  <div
                    style={{
                      width: 1,
                      height: 32,
                      background: T.border,
                      marginRight: 24,
                      flexShrink: 0,
                    }}
                  />
                </React.Fragment>
              ))}
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: 3,
                  flex: 1,
                  minWidth: 0,
                }}
              >
                <span
                  style={{
                    fontSize: 9,
                    fontWeight: 600,
                    letterSpacing: "0.12em",
                    color: T.t4,
                    textTransform: "uppercase",
                    fontFamily: "'DM Mono',monospace",
                  }}
                >
                  SMILES
                </span>
                <span
                  style={{
                    fontSize: 12,
                    color: T.t2,
                    fontFamily: "'DM Mono',monospace",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  {TARGET_COMPOUND.smiles}
                </span>
              </div>
            </div>
          </div>
          {/* conformer tabs */}
          <div
            style={{
              background: T.surface,
              border: `1px solid ${T.border}`,
              borderTop: "none",
              borderRadius: `0 0 ${T.r} ${T.r}`,
              display: "flex",
              alignItems: "center",
              padding: "0 24px",
              marginBottom: 16,
              boxShadow: "0 1px 3px rgba(0,0,0,0.03)",
            }}
          >
            {TARGET_COMPOUND.conformers.map((conf) => {
              const on = activeConformerId === conf.id;
              return (
                <button
                  key={conf.id}
                  onClick={() => setActiveConformerId(conf.id)}
                  style={{
                    height: 40,
                    padding: "0 16px",
                    fontSize: 12.5,
                    fontWeight: on ? 700 : 500,
                    color: on ? T.accent : T.t3,
                    borderBottom: on
                      ? `2px solid ${T.accent}`
                      : "2px solid transparent",
                    marginBottom: -1,
                    border: "none",
                    background: "none",
                    cursor: "pointer",
                    transition: "color .13s",
                    fontFamily: "'DM Sans',sans-serif",
                  }}
                >
                  {conf.label}
                </button>
              );
            })}
            <div style={{ flex: 1 }} />
            <span style={{ fontSize: 10, color: "#C4C4C8" }}>
              Switching conformer updates all panels
            </span>
          </div>
          {/* main 2-col */}
          <div
            style={{ display: "flex", gap: 12, height: 520 }}
            ref={embeddingRef}
          >
            {/* sidebar */}
            <div
              style={{
                width: sidebarOpen ? 280 : 44,
                flexShrink: 0,
                transition: "width .22s cubic-bezier(.4,0,.2,1)",
                overflow: "hidden",
                height: "100%",
                display: "flex",
                flexDirection: "column",
              }}
            >
              {sidebarOpen ? (
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: 10,
                    height: "100%",
                    overflowY: "auto",
                  }}
                >
                  <TargetStructureCard activeConf={activeConf} T={T} />
                  <div style={card()}>
                    <div style={CH}>
                      <span style={secLabel}>Odor Classification</span>
                      <VerifiedBadge verified={activeConf.verified} />
                    </div>
                    <div style={{ padding: "14px 16px" }}>
                      <OdorTaxonomy
                        sensoryCat={activeConf.sensoryCat}
                        olfactoryCat={activeConf.olfactoryCat}
                        descriptors={activeConf.descriptors}
                      />
                    </div>
                  </div>
                </div>
              ) : (
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: 8,
                    paddingTop: 8,
                  }}
                >
                  <button
                    className="sbtn"
                    onClick={() => setSidebarOpen(true)}
                    style={{
                      width: 38,
                      height: 38,
                      border: "none",
                      background: T.surface,
                      borderRadius: 10,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      cursor: "pointer",
                      color: T.t4,
                      boxShadow: "0 1px 4px rgba(0,0,0,0.08)",
                      transition: "all .15s",
                    }}
                  >
                    <svg
                      width="12"
                      height="12"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                    >
                      <path d="M9 18l6-6-6-6" />
                    </svg>
                  </button>
                </div>
              )}
            </div>
            {/* canvas card */}
            <div
              style={{
                flex: 1,
                minWidth: 0,
                height: "100%",
                ...card(),
                display: "flex",
                flexDirection: "column",
                overflow: "hidden",
              }}
            >
              <div style={CH}>
                <div>
                  <div style={secLabel}>Embedding Space</div>
                  <div
                    style={{
                      fontSize: 13,
                      fontWeight: 700,
                      marginTop: 2,
                      color: T.t1,
                      letterSpacing: "-0.025em",
                      fontFamily: "'Syne',sans-serif",
                    }}
                  >
                    Olfactory Manifold
                    <span
                      style={{
                        fontSize: 10.5,
                        color: T.t4,
                        fontWeight: 400,
                        fontFamily: "'DM Sans',sans-serif",
                        marginLeft: 6,
                      }}
                    >
                      UMAP · {activeConf.label}
                    </span>
                  </div>
                </div>
                {/* palette toggle button */}
                <button
                  onClick={() => {
                    setPaletteOpen((p) => !p);
                    if (paletteOpen) setHoveredNode(null);
                  }}
                  title="Odor Classification Color Map"
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: 9,
                    border: `1.5px solid ${paletteOpen ? T.accent : T.border}`,
                    background: paletteOpen ? T.accentLt : T.bg,
                    color: paletteOpen ? T.accent : T.t3,
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    transition: "all .18s",
                    flexShrink: 0,
                    boxShadow: paletteOpen ? `0 0 0 2px ${T.accentLt}` : "none",
                  }}
                >
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <circle cx="12" cy="12" r="10" />
                    <circle cx="12" cy="12" r="3" />
                    <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
                    <circle
                      cx="7"
                      cy="7"
                      r="1.2"
                      fill="currentColor"
                      stroke="none"
                    />
                    <circle
                      cx="17"
                      cy="7"
                      r="1.2"
                      fill="currentColor"
                      stroke="none"
                    />
                    <circle
                      cx="7"
                      cy="17"
                      r="1.2"
                      fill="currentColor"
                      stroke="none"
                    />
                    <circle
                      cx="17"
                      cy="17"
                      r="1.2"
                      fill="currentColor"
                      stroke="none"
                    />
                  </svg>
                </button>
              </div>
              {/* canvas + palette side by side */}
              <div
                style={{
                  flex: 1,
                  display: "flex",
                  minHeight: 0,
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    flex: 1,
                    position: "relative",
                    minWidth: 0,
                    minHeight: 0,
                  }}
                >
                  <EmbeddingCanvas
                    compounds={results}
                    onNodeClick={jump}
                    highlightedId={hlId}
                    flashId={flashId}
                    hoveredNode={hoveredNode}
                    targetPos={activeConf.pos}
                  />
                  {/* bottom-left legend */}
                  <div
                    style={{
                      position: "absolute",
                      bottom: 10,
                      left: 12,
                      display: "flex",
                      alignItems: "center",
                      gap: 10,
                      pointerEvents: "none",
                    }}
                  >
                    {hoveredNode ? (
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 5,
                        }}
                      >
                        <div
                          style={{
                            width: 9,
                            height: 9,
                            borderRadius: "50%",
                            background: hoveredNode.color,
                          }}
                        />
                        <span
                          style={{ fontSize: 9, color: T.t3, fontWeight: 500 }}
                        >
                          <strong>{hoveredNode.label}</strong> ·{" "}
                          {hoveredNode._level} level
                        </span>
                      </div>
                    ) : (
                      <>
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 5,
                          }}
                        >
                          <div
                            style={{
                              width: 20,
                              height: 6,
                              borderRadius: 3,
                              background:
                                "linear-gradient(90deg,#0D9488,#5EEAD4)",
                            }}
                          />
                          <span style={{ fontSize: 9, color: T.t3 }}>
                            High ≥80%
                          </span>
                        </div>
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 5,
                          }}
                        >
                          <div
                            style={{
                              width: 7,
                              height: 7,
                              borderRadius: "50%",
                              background: "#A1A1AA",
                            }}
                          />
                          <span style={{ fontSize: 9, color: T.t3 }}>
                            Lower
                          </span>
                        </div>
                      </>
                    )}
                  </div>
                </div>
                {paletteOpen && (
                  <OdorPalettePanel
                    onClose={() => {
                      setPaletteOpen(false);
                      setHoveredNode(null);
                    }}
                    onHoverNode={setHoveredNode}
                  />
                )}
              </div>
            </div>
          </div>
          {/* similar compounds */}
          <div style={{ marginTop: 20 }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                marginBottom: 12,
                padding: "0 2px",
              }}
            >
              <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
                <span
                  style={{
                    fontSize: 15,
                    fontWeight: 700,
                    color: T.t1,
                    fontFamily: "'DM Sans',sans-serif",
                    letterSpacing: "-0.01em",
                  }}
                >
                  Similar Compounds
                </span>
                <span style={{ fontSize: 12, color: T.t4, fontWeight: 400 }}>
                  ranked by olfactory embedding distance
                </span>
              </div>
              {/* GB2760 filter toggle */}
              <button
                onClick={() => setGbOnly((v) => !v)}
                title="Show only GB2760-approved flavor compounds"
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 7,
                  height: 30,
                  padding: "0 12px",
                  borderRadius: 7,
                  border: `1.5px solid ${gbOnly ? "#16A34A" : "#E4E4E7"}`,
                  background: gbOnly ? "#F0FDF4" : "#FAFAFA",
                  color: gbOnly ? "#15803D" : T.t3,
                  fontFamily: "'DM Sans',sans-serif",
                  fontSize: 11.5,
                  fontWeight: gbOnly ? 700 : 500,
                  cursor: "pointer",
                  transition: "all .16s",
                  boxShadow: gbOnly ? "0 0 0 2px rgba(22,163,74,0.12)" : "none",
                  flexShrink: 0,
                }}
              >
                <svg
                  width="13"
                  height="13"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={gbOnly ? 2.5 : 2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                  {gbOnly && (
                    <polyline
                      points="9 12 11 14 15 10"
                      stroke="currentColor"
                      strokeWidth="2.2"
                    />
                  )}
                </svg>
                <span>GB2760</span>
                {gbOnly && (
                  <span
                    style={{
                      background: "#16A34A",
                      color: "#fff",
                      fontSize: 9,
                      fontWeight: 800,
                      borderRadius: 99,
                      padding: "1px 6px",
                      marginLeft: 2,
                    }}
                  >
                    {results.filter((c) => c.gb2760).length}/{results.length}
                  </span>
                )}
              </button>
            </div>
            {gbOnly && (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 7,
                  marginBottom: 10,
                  padding: "7px 12px",
                  background: "#F0FDF4",
                  border: "1px solid #BBF7D0",
                  borderRadius: 7,
                }}
              >
                <svg
                  width="12"
                  height="12"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#16A34A"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                >
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                </svg>
                <span
                  style={{
                    fontSize: 11.5,
                    color: "#15803D",
                    fontWeight: 500,
                    fontFamily: "'DM Sans',sans-serif",
                  }}
                >
                  Showing only flavor compounds permitted under GB2760 (China
                  National Food Safety Standard)
                </span>
                <button
                  onClick={() => setGbOnly(false)}
                  style={{
                    marginLeft: "auto",
                    background: "none",
                    border: "none",
                    cursor: "pointer",
                    color: "#86EFAC",
                    fontSize: 13,
                    lineHeight: 1,
                    padding: 2,
                  }}
                >
                  ×
                </button>
              </div>
            )}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "180px 1fr 1fr",
                paddingBottom: 8,
              }}
            >
              {["Compound", "Olfactory Classification", "Structure"].map(
                (h) => (
                  <div
                    key={h}
                    style={{
                      fontSize: 9,
                      fontWeight: 700,
                      letterSpacing: "0.1em",
                      color: T.t4,
                      textTransform: "uppercase",
                      fontFamily: "'DM Mono',monospace",
                      paddingLeft: 16,
                    }}
                  >
                    {h}
                  </div>
                ),
              )}
            </div>
            {filteredResults.length === 0 && (
              <div
                style={{
                  textAlign: "center",
                  padding: "40px 0",
                  color: T.t4,
                  fontSize: 13,
                }}
              >
                <div style={{ fontSize: 28, marginBottom: 8 }}>🔍</div>
                <div style={{ fontWeight: 600, color: T.t3, marginBottom: 4 }}>
                  No GB2760-approved results
                </div>
                <div style={{ fontSize: 12 }}>
                  None of the current results are listed in the GB2760 permitted
                  flavoring substances
                </div>
              </div>
            )}
            {filteredResults.map((c, idx) => {
              const isHl = hlId === c.id,
                isHiSim = c.similarity >= 80;
              return (
                <div
                  key={c.id}
                  ref={(el) => {
                    cardRefs.current[c.id] = el;
                  }}
                  className="cpd-row"
                  onClick={() => handleCardClick(c.id)}
                  style={{
                    ...card(),
                    display: "grid",
                    gridTemplateColumns: "180px 1fr 1fr",
                    marginBottom: 10,
                    minHeight: 88,
                    animation: `slideUp ${0.1 + idx * 0.04}s ease both`,
                    border: isHl
                      ? `1.5px solid ${T.accent}`
                      : c.gb2760 && gbOnly
                        ? "1px solid #86EFAC"
                        : "1px solid transparent",
                    boxShadow: isHl
                      ? `0 0 0 3px ${T.accentLt},0 2px 12px rgba(13,148,136,0.14)`
                      : c.gb2760 && gbOnly
                        ? "0 0 0 2px rgba(134,239,172,0.25),0 1px 4px rgba(0,0,0,0.07)"
                        : "0 1px 4px rgba(0,0,0,0.07),0 0 0 1px rgba(0,0,0,0.04)",
                    cursor: "pointer",
                  }}
                >
                  {/* Compound col */}
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 12,
                      padding: "14px 16px",
                      borderRight: `1px solid ${T.border}`,
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        gap: 2,
                        flexShrink: 0,
                      }}
                    >
                      <span
                        style={{
                          fontSize: 9.5,
                          fontWeight: 700,
                          color: isHiSim ? T.accent : T.t4,
                          fontFamily: "'DM Mono',monospace",
                        }}
                      >
                        #{idx + 1}
                      </span>
                      <div
                        style={{
                          fontSize: 15,
                          fontWeight: 800,
                          color: isHiSim ? T.accent : T.t2,
                          fontFamily: "'DM Mono',monospace",
                          lineHeight: 1,
                        }}
                      >
                        {c.similarity}
                        <span style={{ fontSize: 9 }}>%</span>
                      </div>
                      <div
                        style={{
                          height: 2,
                          width: 28,
                          borderRadius: 1,
                          background: isHiSim
                            ? `linear-gradient(90deg,${T.accent},#14B8A6)`
                            : "#D4D4D8",
                        }}
                      />
                    </div>
                    <div>
                      <div
                        className="cpd-name-wrap"
                        onClick={(e) => {
                          e.stopPropagation();
                          window.open(
                            `https://pubchem.ncbi.nlm.nih.gov/compound/${c.cid}`,
                            "_blank",
                          );
                        }}
                        style={{
                          fontSize: 13,
                          fontWeight: 700,
                          color: T.t1,
                          letterSpacing: "-0.02em",
                          fontFamily: "'Syne',sans-serif",
                          lineHeight: 1.2,
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 5,
                          borderRadius: 5,
                          padding: "2px 4px",
                          margin: "-2px -4px",
                          transition: "background .13s,color .13s",
                          cursor: "pointer",
                        }}
                      >
                        {c.name}
                        <span
                          className="cpd-ext"
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                          }}
                        >
                          <svg
                            width="10"
                            height="10"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="#0D9488"
                            strokeWidth="2"
                            strokeLinecap="round"
                          >
                            <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                            <polyline points="15 3 21 3 21 9" />
                            <line x1="10" y1="14" x2="21" y2="3" />
                          </svg>
                        </span>
                      </div>
                      <div
                        style={{
                          fontSize: 9.5,
                          color: T.t4,
                          fontFamily: "'DM Mono',monospace",
                          marginTop: 3,
                        }}
                      >
                        CID {c.cid}
                      </div>
                      {/* GB2760 badge */}
                      {c.gb2760 ? (
                        <div
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 3,
                            marginTop: 5,
                            background: "#F0FDF4",
                            border: "1px solid #86EFAC",
                            borderRadius: 4,
                            padding: "2px 6px",
                          }}
                        >
                          <svg
                            width="8"
                            height="8"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="#16A34A"
                            strokeWidth="2.5"
                            strokeLinecap="round"
                          >
                            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                          </svg>
                          <span
                            style={{
                              fontSize: 8.5,
                              fontWeight: 700,
                              color: "#15803D",
                              letterSpacing: "0.03em",
                            }}
                          >
                            GB2760
                          </span>
                          {c.gb2760_no && (
                            <span
                              style={{
                                fontSize: 8,
                                color: "#86EFAC",
                                fontFamily: "'DM Mono',monospace",
                              }}
                            >
                              #{c.gb2760_no}
                            </span>
                          )}
                        </div>
                      ) : (
                        <div
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 3,
                            marginTop: 5,
                            background: "#FAFAFA",
                            border: "1px solid #E4E4E7",
                            borderRadius: 4,
                            padding: "2px 6px",
                          }}
                        >
                          <svg
                            width="8"
                            height="8"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="#A1A1AA"
                            strokeWidth="2"
                            strokeLinecap="round"
                          >
                            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                          </svg>
                          <span
                            style={{
                              fontSize: 8.5,
                              fontWeight: 500,
                              color: T.t4,
                              letterSpacing: "0.03em",
                            }}
                          >
                            Not in GB2760
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                  {/* Olfactory col */}
                  <div
                    style={{
                      padding: "14px 16px",
                      borderRight: `1px solid ${T.border}`,
                      display: "flex",
                      flexDirection: "column",
                      justifyContent: "center",
                      gap: 6,
                    }}
                  >
                    <div style={{ marginBottom: 2 }}>
                      <VerifiedBadge verified={c.verified || "ai"} />
                    </div>
                    <OdorTaxonomy
                      sensoryCat={c.sensoryCat}
                      olfactoryCat={c.olfactoryCat}
                      descriptors={c.descriptors}
                      compact
                    />
                  </div>
                  {/* Structure col */}
                  <div
                    style={{
                      padding: "10px 14px",
                      display: "flex",
                      alignItems: "center",
                      gap: 10,
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: 4,
                        flex: 1,
                        minWidth: 0,
                      }}
                    >
                      <div>
                        <div
                          style={{
                            fontSize: 8.5,
                            fontWeight: 700,
                            letterSpacing: "0.1em",
                            color: T.t4,
                            textTransform: "uppercase",
                            fontFamily: "'DM Mono',monospace",
                            marginBottom: 2,
                          }}
                        >
                          Formula
                        </div>
                        <span
                          style={{
                            fontSize: 12,
                            fontWeight: 600,
                            color: T.t1,
                            fontFamily: "'DM Mono',monospace",
                          }}
                        >
                          {c.formula}
                        </span>
                      </div>
                      <div style={{ marginTop: 2 }}>
                        <div
                          style={{
                            fontSize: 8.5,
                            fontWeight: 700,
                            letterSpacing: "0.1em",
                            color: T.t4,
                            textTransform: "uppercase",
                            fontFamily: "'DM Mono',monospace",
                            marginBottom: 2,
                          }}
                        >
                          SMILES
                        </div>
                        <SmilesBadge smiles={c.smiles} />
                      </div>
                    </div>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 6,
                        flexShrink: 0,
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          alignItems: "center",
                          gap: 3,
                        }}
                      >
                        <span
                          style={{
                            fontSize: 8,
                            color: T.t4,
                            fontWeight: 600,
                            letterSpacing: "0.06em",
                          }}
                        >
                          2D
                        </span>
                        <div
                          style={{
                            width: 108,
                            height: 82,
                            borderRadius: 6,
                            overflow: "hidden",
                            border: `1px solid ${T.border}`,
                            background: "#fff",
                          }}
                        >
                          <Mol2D />
                        </div>
                      </div>
                      <div
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          alignItems: "center",
                          gap: 3,
                        }}
                      >
                        <span
                          style={{
                            fontSize: 8,
                            color: T.t4,
                            fontWeight: 600,
                            letterSpacing: "0.06em",
                          }}
                        >
                          3D
                        </span>
                        <div
                          className="mol3d-thumb"
                          onClick={(e) => {
                            e.stopPropagation();
                            setModal3D(c);
                          }}
                          style={{
                            position: "relative",
                            cursor: "pointer",
                            borderRadius: 6,
                            overflow: "hidden",
                            width: 108,
                            height: 82,
                            border: `1px solid ${T.border}`,
                            background: "#F8F9FA",
                          }}
                        >
                          <Mol3D />
                          <div
                            className="mol3d-ol"
                            style={{
                              position: "absolute",
                              inset: 0,
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              opacity: 0,
                              transition: "opacity .18s",
                              background: "rgba(0,0,0,0.18)",
                            }}
                          >
                            <span
                              style={{
                                background: "#0D9488",
                                color: "#fff",
                                fontSize: 9.5,
                                fontWeight: 700,
                                padding: "4px 9px",
                                borderRadius: 99,
                                boxShadow: "0 2px 8px rgba(13,148,136,0.45)",
                              }}
                            >
                              Preview
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
      {modal3D && (
        <Mol3DModal compound={modal3D} onClose={() => setModal3D(null)} />
      )}
    </div>
  );
}

export default function App() {
  const [page, setPage] = useState("home"),
    [query, setQuery] = useState("");
  return (
    <ErrorBoundary>
      {page === "results" ? (
        <ResultsPage query={query} onBack={() => setPage("home")} />
      ) : (
        <HomePage
          onSearch={(q) => {
            setQuery(q);
            setPage("results");
          }}
        />
      )}
    </ErrorBoundary>
  );
}
