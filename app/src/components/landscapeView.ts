export type TerrainView = { bearing: number; overhead: boolean; zoom: number };

export const defaultTerrainView: TerrainView = { bearing: 0, overhead: false, zoom: 1 };

export function rotateView(view: TerrainView, degrees: number): TerrainView {
  if (view.overhead) return view;
  const bearing = Math.round((view.bearing + degrees) % 360);
  return { ...view, bearing: (bearing + 360) % 360 };
}

export function zoomView(view: TerrainView, amount: number): TerrainView {
  return { ...view, zoom: Math.max(.75, Math.min(1.75, view.zoom + amount)) };
}
