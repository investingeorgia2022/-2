import type { VilnaPdfHotspot } from "../components/VilnaPdfInteractiveViewer";
import type { AudioSyncSegment, SyncHotspotLike } from "../types/audioSync";
import {
  buildIndexedMainTokens,
  normalizeLineFingerprint,
  resolveSyncHotspots as resolveAnchorSyncHotspots,
  toPlainHebrew,
  type AnchorMatchStatus,
  type AnchorResolutionResult,
  type ResolveAnchorOptions as BaseResolveAnchorOptions,
  type SegmentResolutionStatus,
  type SingleAnchorResolution,
} from "./syncAnchorResolver";

export interface ResolveAnchorOptions extends BaseResolveAnchorOptions {
  /** Optional currently rendered dafId; segments targeting another dafId return empty matches. */
  currentDafId?: string | undefined;
}

export type {
  AnchorMatchStatus,
  AnchorResolutionResult,
  SegmentResolutionStatus,
  SingleAnchorResolution,
};

export { buildIndexedMainTokens, normalizeLineFingerprint, toPlainHebrew };

/**
 * Maps a sync segment's stable `WordAnchor[]` references to extracted
 * `VilnaPdfHotspot` elements using normalized Hebrew word matching,
 * neighbor/row context, occurrence counts, and section isolation.
 */
export function resolveSyncHotspots<T extends SyncHotspotLike = VilnaPdfHotspot>(
  hotspots: readonly T[],
  segment: Pick<AudioSyncSegment, "id" | "anchors" | "dafId">,
  options: ResolveAnchorOptions = {},
): AnchorResolutionResult<T> {
  if (
    options.currentDafId &&
    segment.dafId &&
    segment.dafId !== options.currentDafId
  ) {
    return {
      segmentId: segment.id,
      status: "unresolved",
      hotspotIds: [],
      hotspots: [],
      anchorResults: [],
      resolvedCount: 0,
      unresolvedCount: segment.anchors.length,
      ambiguousCount: 0,
      diagnostics: [`segment-daf-mismatch:${segment.dafId}!=${options.currentDafId}`],
    };
  }
  return resolveAnchorSyncHotspots(hotspots, segment, options);
}
