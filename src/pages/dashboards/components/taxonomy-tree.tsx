import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { ChevronRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import { LINEAGE_ORDER, NONE } from "../constants";
import { useDashboard } from "../dashboard-context";
import { useChartPalette } from "../theme";
import { useChartTooltip, type TooltipContent } from "../tooltip-context";
import type { DimKey, IndexedSpecies } from "../types";
import { lineageColor, passes, percent } from "../utils";

/**
 * Collapsible taxonomy tree (lineage → genus → section → species), adapted from the BEM
 * "Classificação taxonômica" panel. Selecting a group filters every other chart; the tree keeps
 * the parent and the siblings of the selected group visible so the user can move sideways.
 */

type Rank = "root" | "lineage" | "genus" | "section" | "species";

interface TaxonNode {
  key: string;
  rank: Rank;
  /** Raw value (lineage, genus or section name, `NONE`, or the species name). */
  name: string;
  value: number;
  /** Filter values that select this node: [lineage, genus?, section?]. */
  path: string[];
  lineage: string;
  parent: TaxonNode | null;
  children: TaxonNode[];
  species?: IndexedSpecies;
}

interface PlacedNode {
  node: TaxonNode;
  depth: number;
  row: number;
  open: boolean;
  parent: PlacedNode | null;
}

const PATH_DIMS: DimKey[] = ["lineage", "genus", "section"];
const CHILD_RANK: Partial<Record<Rank, Rank>> = {
  root: "lineage",
  lineage: "genus",
};
const ROW = 26;
const MARGIN_LEFT = 24;
const MARGIN_RIGHT = 24;
const SPECIES_RADIUS = 5;
const LABEL_GAP = 8;
const COLUMN_GAP = 28;
/** Extra space between leaves of different parents, so sibling groups read as groups. */
const COUSIN_GAP = 0.25;
const NAME_SIZE = 13;
const META_SIZE = 11.5;
const META_MAX_CHARS = 42;
const MOBILE_BREAKPOINT = 640;

/* ---------------------------------------------------------------- hierarchy */

function groupBy<T>(items: T[], keyOf: (_item: T) => string): Map<string, T[]> {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    const key = keyOf(item);
    const group = groups.get(key);
    if (group) group.push(item);
    else groups.set(key, [item]);
  }
  return groups;
}

const noneLast = (a: string, b: string) => (a === NONE ? 1 : 0) - (b === NONE ? 1 : 0);

function bySizeThenName([a, aItems]: [string, unknown[]], [b, bItems]: [string, unknown[]]) {
  return noneLast(a, b) || bItems.length - aItems.length || a.localeCompare(b);
}

function addChild(
  parent: TaxonNode,
  rank: Rank,
  name: string,
  items: IndexedSpecies[],
  path: string[]
): TaxonNode {
  const child: TaxonNode = {
    key: `${parent.key}/${name}`,
    rank,
    name,
    value: items.length,
    path,
    lineage: path[0] ?? parent.lineage,
    parent,
    children: [],
  };
  parent.children.push(child);
  return child;
}

function addSpecies(parent: TaxonNode, items: IndexedSpecies[]) {
  for (const s of [...items].sort((a, b) => a.name.localeCompare(b.name))) {
    parent.children.push({
      key: `species-${s.id}`,
      rank: "species",
      name: s.name,
      value: 1,
      path: parent.path,
      lineage: s.lineage,
      parent,
      children: [],
      species: s,
    });
  }
}

function lineageRank(lineage: string) {
  return LINEAGE_ORDER.indexOf(lineage) + 1 || LINEAGE_ORDER.length + 1;
}

function buildTree(species: IndexedSpecies[]): TaxonNode {
  const root: TaxonNode = {
    key: "root",
    rank: "root",
    name: "",
    value: species.length,
    path: [],
    lineage: "",
    parent: null,
    children: [],
  };
  const lineages = [...groupBy(species, (s) => s.lineage)].sort(
    ([a], [b]) => noneLast(a, b) || lineageRank(a) - lineageRank(b) || a.localeCompare(b)
  );
  for (const [lineage, inLineage] of lineages) {
    const lineageNode = addChild(root, "lineage", lineage, inLineage, [lineage]);
    for (const [genus, inGenus] of [...groupBy(inLineage, (s) => s.genus)].sort(bySizeThenName)) {
      const genusNode = addChild(lineageNode, "genus", genus, inGenus, [lineage, genus]);
      const sections = groupBy(inGenus, (s) => s.section ?? NONE);
      // Most genera have no infrageneric sections: their species hang from the genus directly.
      if (sections.size === 1 && sections.has(NONE)) {
        addSpecies(genusNode, inGenus);
        continue;
      }
      for (const [section, inSection] of [...sections].sort(bySizeThenName)) {
        const sectionNode = addChild(genusNode, "section", section, inSection, [
          lineage,
          genus,
          section,
        ]);
        addSpecies(sectionNode, inSection);
      }
    }
  }
  return root;
}

function findNode(root: TaxonNode, path: string[]): TaxonNode {
  let node = root;
  for (const value of path) {
    const child = node.children.find((c) => c.rank !== "species" && c.name === value);
    if (!child) break;
    node = child;
  }
  return node;
}

/**
 * The taxonomic path selected by the filters, taken only while each level has exactly one value
 * (a genus selected elsewhere, e.g. in the heatmap, also resolves its lineage).
 */
function selectedPath(filters: Record<DimKey, string[]>, species: IndexedSpecies[]): string[] {
  let lineage = filters.lineage.length === 1 ? filters.lineage[0] : null;
  if (!lineage && !filters.lineage.length && filters.genus.length === 1) {
    const genus = filters.genus[0];
    const lineages = new Set(species.filter((s) => s.genus === genus).map((s) => s.lineage));
    if (lineages.size === 1) lineage = [...lineages][0];
  }
  if (!lineage) return [];
  const path = [lineage];
  if (filters.genus.length !== 1) return path;
  path.push(filters.genus[0]);
  if (filters.section.length === 1) path.push(filters.section[0]);
  return path;
}

/* ---------------------------------------------------------------- layout */

function layoutTree(top: TaxonNode, focus: TaxonNode, expanded: Set<string>): PlacedNode[] {
  const placed: PlacedNode[] = [];
  let cursor = 0;
  let lastLeafParent: TaxonNode | null | undefined;

  function visit(node: TaxonNode, depth: number, parent: PlacedNode | null): PlacedNode {
    const open =
      node.children.length > 0 && (node === top || node === focus || expanded.has(node.key));
    const item: PlacedNode = { node, depth, row: 0, open, parent };
    placed.push(item);
    if (open) {
      const children = node.children.map((child) => visit(child, depth + 1, item));
      item.row = (children[0].row + children[children.length - 1].row) / 2;
    } else {
      if (lastLeafParent !== undefined && lastLeafParent !== node.parent) cursor += COUSIN_GAP;
      item.row = cursor;
      cursor += 1;
      lastLeafParent = node.parent;
    }
    return item;
  }

  visit(top, 0, null);
  return placed;
}

let measureContext: CanvasRenderingContext2D | null | undefined;
let measureFamily = "sans-serif";

function textWidth(text: string, size: number, weight = 400): number {
  if (measureContext === undefined) {
    measureContext =
      typeof document !== "undefined" ? document.createElement("canvas").getContext("2d") : null;
    if (typeof document !== "undefined") {
      measureFamily = getComputedStyle(document.body).fontFamily || measureFamily;
    }
  }
  if (!measureContext) return text.length * size * 0.56;
  measureContext.font = `${weight} ${size}px ${measureFamily}`;
  return measureContext.measureText(text).width;
}

const clip = (text: string, max: number) =>
  text.length > max ? `${text.slice(0, max - 1)}…` : text;

/* ---------------------------------------------------------------- component */

export function TaxonomyTree() {
  const palette = useChartPalette();
  const { t } = useTranslation();
  const { species, filters, setDimensions, openSpecies, formatValue } = useDashboard();
  const { show, hide } = useChartTooltip();
  const itemRefs = useRef(new Map<string, SVGGElement>());
  const [pendingFocus, setPendingFocus] = useState<string | null>(null);

  const path = selectedPath(filters, species);
  // The tree ignores the dimensions of the selected path, so the parent and the siblings of the
  // selection stay visible; every other active filter still applies.
  const depth = path.length;
  const pool = useMemo(
    () => species.filter((s) => passes(s, filters, PATH_DIMS.slice(0, depth))),
    [species, filters, depth]
  );
  const root = useMemo(() => buildTree(pool), [pool]);
  const focus = findNode(root, path);
  const top = focus.parent ?? focus;

  const [expanded, setExpanded] = useState<Set<string>>(() =>
    typeof window !== "undefined" && window.innerWidth < MOBILE_BREAKPOINT
      ? new Set()
      : new Set(root.children.map((child) => child.key))
  );
  const [seenFocus, setSeenFocus] = useState(focus.key);
  if (focus.key !== seenFocus) {
    setSeenFocus(focus.key);
    setExpanded(new Set());
  }
  const [activeKey, setActiveKey] = useState(focus.key);

  const placed = useMemo(() => layoutTree(top, focus, expanded), [top, focus, expanded]);
  const order = useMemo(() => [...placed].sort((a, b) => a.row - b.row), [placed]);
  const tabbableKey = placed.some((p) => p.node.key === activeKey) ? activeKey : focus.key;

  useEffect(() => {
    if (!pendingFocus) return;
    itemRefs.current.get(pendingFocus)?.focus();
    setPendingFocus(null);
  }, [pendingFocus, placed]);

  const onPath = new Set<string>();
  for (let node: TaxonNode | null = focus; node; node = node.parent) onPath.add(node.key);

  /* ------------------------------------------------------------ labels */

  const rankLabel = (rank: Rank) => t(`dashboards_page.tree.levels.${rank}`);
  const countLabel = (rank: Rank, count: number) =>
    t(`dashboards_page.tree.rank_count.${rank}`, { count });

  function displayName(node: TaxonNode): string {
    if (node.rank === "root") return t("dashboards_page.tree.root");
    if (node.rank === "lineage") return formatValue("lineage", node.name);
    if (node.rank === "section") return formatValue("section", node.name);
    return node.name;
  }

  const isItalic = (node: TaxonNode) =>
    node.rank === "genus" ||
    node.rank === "species" ||
    (node.rank === "section" && node.name !== NONE);

  function childRank(node: TaxonNode): Rank {
    return CHILD_RANK[node.rank] ?? node.children[0]?.rank ?? "species";
  }

  function meta(item: PlacedNode): string {
    const { node } = item;
    if (node.species) {
      const { authors, year } = node.species;
      return clip([authors, year].filter(Boolean).join(", "), META_MAX_CHARS);
    }
    const count = countLabel("species", node.value);
    if (item.open || !node.children.length || childRank(node) === "species") return count;
    return `${count} · ${countLabel(childRank(node), node.children.length)}`;
  }

  /* ------------------------------------------------------------ geometry */

  const radius = (node: TaxonNode) =>
    node.species ? SPECIES_RADIUS : 3 + 9 * Math.sqrt(node.value / Math.max(1, top.value));

  const columns: number[] = [];
  for (const item of placed) {
    const weight = item.node === focus || item.depth === 0 ? 700 : 400;
    const width =
      radius(item.node) +
      LABEL_GAP +
      textWidth(displayName(item.node), NAME_SIZE, weight) +
      LABEL_GAP +
      textWidth(meta(item), META_SIZE);
    columns[item.depth] = Math.max(columns[item.depth] ?? 0, width);
  }
  const columnX = [0];
  columns.forEach((width, depth) => {
    columnX[depth + 1] = columnX[depth] + width + COLUMN_GAP;
  });
  const lastDepth = columns.length - 1;
  const svgWidth = Math.ceil(
    MARGIN_LEFT + columnX[lastDepth] + (columns[lastDepth] ?? 0) + MARGIN_RIGHT
  );
  const maxRow = Math.max(0, ...placed.map((p) => p.row));
  const svgHeight = Math.ceil((maxRow + 2) * ROW);
  const xOf = (item: PlacedNode) => MARGIN_LEFT + columnX[item.depth];
  const yOf = (item: PlacedNode) => ROW + item.row * ROW;

  /* ------------------------------------------------------------ actions */

  function select(nextPath: string[]) {
    setDimensions({
      lineage: nextPath[0] ? [nextPath[0]] : [],
      genus: nextPath[1] ? [nextPath[1]] : [],
      section: nextPath[2] ? [nextPath[2]] : [],
    });
  }

  /** Keyboard activation keeps focus on the item; a mouse click does not, to avoid a stray tooltip. */
  function activate(node: TaxonNode, fromKeyboard = false) {
    hide();
    setActiveKey(node.key);
    if (node.species) {
      openSpecies(node.species);
      return;
    }
    if (node.rank === "root") select([]);
    else if (node === focus) select(node.path.slice(0, -1));
    else select(node.path);
    if (fromKeyboard) setPendingFocus(node.key);
  }

  function moveTo(item: PlacedNode | undefined) {
    if (!item) return;
    setActiveKey(item.node.key);
    itemRefs.current.get(item.node.key)?.focus();
  }

  function toggleExpanded(key: string, open: boolean) {
    setExpanded((current) => {
      const next = new Set(current);
      if (open) next.add(key);
      else next.delete(key);
      return next;
    });
    setActiveKey(key);
    setPendingFocus(key);
  }

  function handleKeyDown(event: KeyboardEvent<SVGGElement>, item: PlacedNode) {
    const index = order.indexOf(item);
    const { node } = item;
    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        moveTo(order[index + 1]);
        break;
      case "ArrowUp":
        event.preventDefault();
        moveTo(order[index - 1]);
        break;
      case "ArrowRight":
        event.preventDefault();
        if (!item.open && node.children.length) toggleExpanded(node.key, true);
        else if (item.open) moveTo(placed.find((p) => p.parent === item));
        break;
      case "ArrowLeft":
        event.preventDefault();
        if (item.open && expanded.has(node.key)) toggleExpanded(node.key, false);
        else moveTo(item.parent ?? undefined);
        break;
      case "Enter":
      case " ":
        event.preventDefault();
        activate(node, true);
        break;
      case "Escape":
        hide();
        break;
    }
  }

  function tooltip(item: PlacedNode): TooltipContent {
    const { node } = item;
    if (node.species) {
      return {
        title: node.name,
        italic: true,
        rows: [
          [formatValue("lineage", node.species.lineage), t("dashboards_page.dims.lineage")],
          [node.species.year ? String(node.species.year) : "—", t("dashboards_page.table.year")],
        ],
        footer: t("dashboards_page.tooltip.click_to_open"),
      };
    }
    const rows: [string, string][] = [[String(node.value), t("dashboards_page.tooltip.species")]];
    if (node !== focus && focus.value) {
      rows.push([
        `${percent(node.value, focus.value)}%`,
        t("dashboards_page.tree.of_group", { group: displayName(focus) }),
      ]);
    }
    if (node.children.length && childRank(node) !== "species") {
      rows.push([String(node.children.length), rankLabel(childRank(node)).toLowerCase()]);
    }
    const hint =
      node.rank === "root"
        ? t("dashboards_page.tree.click_root")
        : t("dashboards_page.tooltip.click_to_focus");
    return {
      title: displayName(node),
      italic: isItalic(node),
      rows,
      footer: `${rankLabel(node.rank)} · ${hint}`,
    };
  }

  /* ------------------------------------------------------------ render */

  const crumbs: TaxonNode[] = [];
  for (let node: TaxonNode | null = focus; node; node = node.parent) crumbs.unshift(node);

  if (!pool.length) {
    return (
      <p className="py-10 text-center text-sm text-muted-foreground">
        {t("dashboards_page.tree.empty")}
      </p>
    );
  }

  return (
    <div className="w-full">
      <nav
        aria-label={t("dashboards_page.tree.breadcrumb")}
        className="mb-2 flex flex-wrap items-center gap-1 text-xs"
      >
        {crumbs.map((node, index) => {
          const last = index === crumbs.length - 1;
          return (
            <span key={node.key} className="inline-flex items-center gap-1">
              {index > 0 ? (
                <ChevronRight className="h-3 w-3 text-muted-foreground/70" aria-hidden />
              ) : null}
              {last ? (
                <span
                  aria-current="location"
                  className={cn(
                    "px-1.5 py-0.5 font-semibold text-foreground",
                    isItalic(node) && "italic"
                  )}
                >
                  {displayName(node)}
                </span>
              ) : (
                <button
                  type="button"
                  className={cn(
                    "rounded px-1.5 py-0.5 font-medium text-lumm-link hover:bg-muted",
                    isItalic(node) && "italic"
                  )}
                  onClick={() => select(node.path)}
                >
                  {displayName(node)}
                </button>
              )}
            </span>
          );
        })}
      </nav>

      <div className="overflow-x-auto pb-1">
        <svg
          data-chart-svg
          width={svgWidth}
          height={svgHeight}
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          role="tree"
          aria-label={t("dashboards_page.tree.label")}
          className="block max-w-none"
        >
          {placed.map((item) => {
            if (!item.parent) return null;
            const from = item.parent;
            const highlighted = onPath.has(item.node.key);
            const x0 = xOf(from);
            const y0 = yOf(from);
            const x1 = xOf(item);
            const y1 = yOf(item);
            const mid = (x0 + x1) / 2;
            return (
              <path
                key={`link-${item.node.key}`}
                d={`M${x0},${y0}C${mid},${y0} ${mid},${y1} ${x1},${y1}`}
                fill="none"
                stroke={highlighted ? palette.accent : palette.axis}
                strokeWidth={highlighted ? 2 : 1.2}
                pointerEvents="none"
              />
            );
          })}

          {placed.map((item) => {
            const { node } = item;
            const isFocus = node === focus && node.rank !== "root";
            const r = radius(node);
            const lineageFill = node.lineage ? lineageColor(palette, node.lineage) : palette.no;
            const coloredRank = node.rank === "lineage" || node.rank === "species";
            const base = coloredRank ? lineageFill : palette.no;
            const fill = isFocus ? palette.accent : item.open ? palette.surface : base;
            const stroke = isFocus || node.species ? "none" : item.open ? base : "none";
            const weight = isFocus || item.depth === 0 ? 700 : 400;
            const name = displayName(node);
            const label = node.species
              ? t("dashboards_page.a11y.open_species", { name })
              : t("dashboards_page.a11y.focus_node", {
                  level: rankLabel(node.rank),
                  value: name,
                  count: node.value,
                });
            return (
              <g
                key={node.key}
                ref={(element) => {
                  if (element) itemRefs.current.set(node.key, element);
                  else itemRefs.current.delete(node.key);
                }}
                transform={`translate(${xOf(item)},${yOf(item)})`}
                role="treeitem"
                aria-level={item.depth + 1}
                aria-selected={isFocus}
                aria-expanded={node.species ? undefined : item.open}
                aria-label={label}
                tabIndex={node.key === tabbableKey ? 0 : -1}
                className="group cursor-pointer outline-none"
                onClick={() => activate(node)}
                onKeyDown={(event) => handleKeyDown(event, item)}
                onPointerMove={(event) => show(event.clientX, event.clientY, tooltip(item))}
                onPointerLeave={hide}
                onFocus={(event) => {
                  setActiveKey(node.key);
                  const box = event.currentTarget.getBoundingClientRect();
                  show(box.left + box.width / 2, box.bottom, tooltip(item));
                }}
                onBlur={hide}
              >
                <circle
                  r={r + 3}
                  fill="transparent"
                  stroke={isFocus ? palette.accent : "transparent"}
                  strokeWidth={2}
                  className="group-hover:stroke-foreground/60 group-focus-visible:stroke-foreground"
                />
                <circle r={r} fill={fill} stroke={stroke} strokeWidth={1.5} />
                <text
                  x={r + LABEL_GAP}
                  y={4.5}
                  fontSize={item.depth === 0 ? NAME_SIZE + 1 : NAME_SIZE}
                  fontWeight={weight}
                  fill={palette.ink}
                  stroke={palette.surface}
                  strokeWidth={4}
                  strokeLinejoin="round"
                  paintOrder="stroke"
                >
                  <tspan fontStyle={isItalic(node) ? "italic" : undefined}>{name}</tspan>
                  <tspan
                    dx={LABEL_GAP}
                    fontSize={META_SIZE}
                    fontWeight={400}
                    className="fill-muted-foreground"
                  >
                    {meta(item)}
                  </tspan>
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
