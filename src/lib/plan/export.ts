import { carpetArea, dimLabel, plotArea, roomArea, type FloorPlan } from "./types";

function download(name: string, blob: Blob) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

function inlineSvg(svg: SVGSVGElement) {
  const clone = svg.cloneNode(true) as SVGSVGElement;
  // resolve CSS variables so the file renders standalone
  const css = getComputedStyle(document.documentElement);
  let s = new XMLSerializer().serializeToString(clone);
  s = s.replace(/var\((--[\w-]+)\)/g, (_, v) => css.getPropertyValue(v).trim() || "#000");
  return s;
}

export function exportSvg(svg: SVGSVGElement, name: string) {
  download(`${name}.svg`, new Blob([inlineSvg(svg)], { type: "image/svg+xml" }));
}

export function exportPng(svg: SVGSVGElement, name: string, width = 2000) {
  const vb = svg.viewBox.baseVal;
  const height = Math.round((width * vb.height) / vb.width);
  const img = new Image();
  img.onload = () => {
    const c = document.createElement("canvas");
    c.width = width;
    c.height = height;
    const ctx = c.getContext("2d")!;
    ctx.drawImage(img, 0, 0, width, height);
    c.toBlob((b) => b && download(`${name}.png`, b));
  };
  img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(inlineSvg(svg));
}

export function exportJson(plan: FloorPlan) {
  download(`${plan.id}.json`, new Blob([JSON.stringify(plan, null, 2)], { type: "application/json" }));
}

export function exportRoomScheduleCsv(plan: FloorPlan) {
  const rows = [["Room", "Type", "Dimensions", "Area (sq ft)", "X (ft)", "Y (ft)"], ...plan.rooms.map((r) => [r.name, r.type, dimLabel(r), String(roomArea(r)), String(r.x), String(r.y)])];
  rows.push([], ["Plot area", "", `${plan.plotWidth}' x ${plan.plotLength}'`, String(plotArea(plan))], ["Carpet area", "", "", String(Math.round(carpetArea(plan)))]);
  download(`${plan.id}-rooms.csv`, new Blob([rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(",")).join("\n")], { type: "text/csv" }));
}
