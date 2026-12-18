export type DistanceUnit = "blocks" | "km";

export function formatDistance(
  distanceCm: number,
  unit: DistanceUnit = "km"
): string {
  if (unit === "blocks") {
    return Math.floor(distanceCm / 100).toLocaleString();
  }

  return `${(distanceCm / 100000).toLocaleString(undefined, {
    maximumFractionDigits: 2,
  })} km`;
}