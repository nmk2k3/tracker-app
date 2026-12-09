// First launch, step 1 (surface brief, revision 2): the languages as a two-column grid
// of compact tiles, each a doodled landmark above the language's own name. The
// selected tile wears an accent ring and a small check badge that pops in when the
// user picks it. Built from data: with more than MAX_TILES languages the grid shows
// MAX_TILES − 1 of them (always including the selected one) and a "more" tile that
// opens the picker sheet with the full list.
import { useEffect, useState } from 'react';
import { Animated, Text, View } from 'react-native';

import type { LandmarkId } from '../../../../platform/i18n';
import { Icon } from '../../../../ui/icons';
import { LandmarkSketch, useSketchTimeline } from '../../../../ui/landmark-sketch';
import { PickerSheet } from '../../../../ui/picker-sheet';
import { TapTarget } from '../../../../ui/tap-target';
import { useTheme } from '../../../../ui/theme';
import { useReduceMotion } from '../../../../ui/use-reduce-motion';

export type LanguageTileOption<T extends string> = {
  value: T;
  /** The endonym, the same in every UI language. */
  name: string;
  /** A short mark for the picker sheet's glyph column, e.g. "VI". */
  glyph: string;
  landmark: LandmarkId;
};

/** Tiles shown before the grid folds the rest into a "more" tile. */
export const MAX_TILES = 4;
export const TILE_MIN_HEIGHT = 140;
export const SKETCH_SIZE = 96;
const BADGE = 24;

/** The options the grid shows as tiles, and whether a "more" tile follows them. */
export function visibleTiles<T extends string>(options: readonly LanguageTileOption<T>[], selected: T) {
  if (options.length <= MAX_TILES) return { tiles: options, overflow: false };
  const head = options.slice(0, MAX_TILES - 1);
  if (head.some((option) => option.value === selected)) return { tiles: head, overflow: true };
  const chosen = options.find((option) => option.value === selected);
  return { tiles: chosen ? [...head.slice(0, -1), chosen] : head, overflow: true };
}

function CheckBadge({ pop, testID }: { pop: boolean; testID: string }) {
  const { colors, radius } = useTheme();
  const [scale] = useState(() => new Animated.Value(pop ? 0.4 : 1));
  useEffect(() => {
    if (!pop) return;
    const spring = Animated.spring(scale, { toValue: 1, speed: 24, bounciness: 9, useNativeDriver: true });
    spring.start();
    return () => spring.stop();
  }, [pop, scale]);
  return (
    <Animated.View
      style={{
        position: 'absolute',
        top: 8,
        right: 8,
        width: BADGE,
        height: BADGE,
        borderRadius: radius.full,
        backgroundColor: colors.accent,
        alignItems: 'center',
        justifyContent: 'center',
        transform: [{ scale }],
      }}
      testID={testID}
    >
      <Icon name="check" color={colors.onAccent} size={14} />
    </Animated.View>
  );
}

export function LanguageTiles<T extends string>({
  options,
  selected,
  onSelect,
  label,
  moreLabel,
  cancelLabel,
  closeLabel,
  drawIn,
  testIDPrefix,
}: {
  options: readonly LanguageTileOption<T>[];
  selected: T;
  onSelect: (value: T) => void;
  /** The group's name: "Ngôn ngữ". Also the picker sheet's title. */
  label: string;
  moreLabel: string;
  cancelLabel: string;
  closeLabel: string;
  /** Whether the sketches draw themselves in (the first time the step shows). */
  drawIn: boolean;
  /** Tile testIDs are `<prefix>.<value>`; the "more" tile is `<prefix>.more`. */
  testIDPrefix: string;
}) {
  const { colors, radius, spacing, typography } = useTheme();
  const reduceMotion = useReduceMotion();
  // The badge pops only for a pick the user makes, not for the preselected language.
  const [picked, setPicked] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const { tiles, overflow } = visibleTiles(options, selected);
  // ONE draw-in timeline for the whole grid, started once from the frame it is on show;
  // each tile reads its staggered slice of it.
  const sketchProgress = useSketchTimeline(tiles.length, drawIn);

  const pick = (value: T) => {
    setPicked(true);
    if (value !== selected) onSelect(value);
  };

  const tileStyle = (isSelected: boolean) => ({
    flex: 1,
    minHeight: TILE_MIN_HEIGHT,
    paddingVertical: spacing[2],
    paddingHorizontal: spacing[2],
    gap: spacing[1],
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: isSelected ? colors.accent : colors.borderHairline,
    backgroundColor: colors.surfaceRaised,
  });

  const cells = [
    ...tiles.map((option, index) => {
      const isSelected = option.value === selected;
      const id = `${testIDPrefix}.${option.value}`;
      return (
        <TapTarget
          key={option.value}
          accessibilityRole="radio"
          accessibilityLabel={option.name}
          accessibilityState={{ checked: isSelected }}
          onPress={() => pick(option.value)}
          testID={id}
          style={tileStyle(isSelected)}
        >
          <LandmarkSketch
            id={option.landmark}
            size={SKETCH_SIZE}
            progress={sketchProgress(index)}
            testID={`${id}.sketch`}
          />
          <Text
            numberOfLines={2}
            style={[typography.body, { color: colors.inkPrimary, textAlign: 'center' }]}
            testID={`${id}.name`}
          >
            {option.name}
          </Text>
          {isSelected ? <CheckBadge pop={picked && !reduceMotion} testID={`${id}.check`} /> : null}
        </TapTarget>
      );
    }),
    ...(overflow
      ? [
          <TapTarget
            key="more"
            accessibilityRole="button"
            accessibilityLabel={moreLabel}
            onPress={() => setSheetOpen(true)}
            testID={`${testIDPrefix}.more`}
            style={tileStyle(false)}
          >
            <View style={{ width: SKETCH_SIZE, height: SKETCH_SIZE, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="globe-simple" color={colors.inkSecondary} size={40} />
            </View>
            <Text numberOfLines={2} style={[typography.body, { color: colors.inkPrimary, textAlign: 'center' }]}>
              {moreLabel}
            </Text>
          </TapTarget>,
        ]
      : []),
  ];

  const rows = [];
  for (let index = 0; index < cells.length; index += 2) {
    rows.push(
      <View key={index} style={{ flexDirection: 'row', gap: spacing[3] }}>
        {cells[index]}
        {cells[index + 1] ?? <View style={{ flex: 1 }} />}
      </View>,
    );
  }

  return (
    <>
      <View
        accessibilityRole="radiogroup"
        accessibilityLabel={label}
        style={{ gap: spacing[3] }}
        testID={`${testIDPrefix}.grid`}
      >
        {rows}
      </View>
      {overflow ? (
        <PickerSheet
          visible={sheetOpen}
          title={label}
          cancelLabel={cancelLabel}
          closeLabel={closeLabel}
          options={options.map((option) => ({
            value: option.value,
            glyph: option.glyph,
            name: option.name,
            accessibilityLabel: option.name,
          }))}
          selected={selected}
          onSelect={pick}
          onClose={() => setSheetOpen(false)}
          testID={`${testIDPrefix}Sheet`}
          rowTestIDPrefix={`${testIDPrefix}Sheet`}
        />
      ) : null}
    </>
  );
}
