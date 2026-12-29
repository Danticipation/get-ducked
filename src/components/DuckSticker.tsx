import React, { useEffect, useRef, useState, type Ref } from 'react';
import {
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type GestureResponderEvent,
} from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import ViewShot, { type ViewShotRef } from 'react-native-view-shot';
import { DUCK_IMAGES, DUCK_REGISTRY } from '../constants/ducks';
import {
  DEFAULT_DUCK_SIZE,
  DEFAULT_QR_POSITION,
  DEFAULT_QR_SIZE,
  getQrAccessory,
  getQrPalette,
  MAX_DUCK_SIZE,
  MAX_QR_SIZE,
  MIN_DUCK_SIZE,
  MIN_QR_SIZE,
} from '../constants/qrCustomization';
import type { QrPosition, QrStyle } from '../types';

const QR_FRAME = 14;
const QR_SIZE_STEP = 8;
const DUCK_SIZE_STEP = 20;

function clampNumber(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

interface Props {
  value: string;
  style: QrStyle;
  /** QR code size in px. Defaults to 82. */
  qrSize?: number;
  /** Duck canvas size in px. Defaults to 340. */
  duckSize?: number;
  /** Initial QR position as percentages of the sticker area (0-1). Defaults to lower-center. */
  initialQrPosition?: QrPosition;
  /** Called whenever the user finishes dragging the QR. Persist this if you want the placement saved. */
  onQrPositionChange?: (position: QrPosition) => void;
  /** Called when the user changes the QR size with the on-screen controls. */
  onQrSizeChange?: (size: number) => void;
  /** Called when the user changes the duck size with the on-screen controls. */
  onDuckSizeChange?: (size: number) => void;
  /** Show a faint grid / guides while dragging. */
  showGuides?: boolean;
  /** Optional ref for capturing the sticker square (without the labels and controls below it) as a PNG. */
  captureRef?: Ref<ViewShotRef>;
}

function normalizePosition(position?: Partial<QrPosition> | null): QrPosition {
  return {
    x: typeof position?.x === 'number' && Number.isFinite(position.x) ? position.x : DEFAULT_QR_POSITION.x,
    y: typeof position?.y === 'number' && Number.isFinite(position.y) ? position.y : DEFAULT_QR_POSITION.y,
  };
}

function clampPosition(position: QrPosition, duckSize: number, qrSize: number): QrPosition {
  if (duckSize <= 0) return position;
  const half = Math.min(0.5, (qrSize + QR_FRAME) / 2 / duckSize);
  const min = half;
  const max = 1 - half;
  return {
    x: Math.max(min, Math.min(max, position.x)),
    y: Math.max(min, Math.min(max, position.y)),
  };
}

export default function DuckSticker({
  value,
  style,
  qrSize: qrSizeProp = DEFAULT_QR_SIZE,
  duckSize: duckSizeProp = DEFAULT_DUCK_SIZE,
  initialQrPosition,
  onQrPositionChange,
  onQrSizeChange,
  onDuckSizeChange,
  showGuides = false,
  captureRef,
}: Props) {
  const palette = getQrPalette(style.paletteId);
  const accessory = getQrAccessory(style.accessoryId);
  const duck = DUCK_REGISTRY.find((d) => d.id === style.duckId);
  const duckImage = DUCK_IMAGES[style.duckId] ?? DUCK_IMAGES.classic;

  const [qrSize, setQrSize] = useState(() => clampNumber(qrSizeProp, MIN_QR_SIZE, MAX_QR_SIZE));
  const [duckSize, setDuckSize] = useState(() => clampNumber(duckSizeProp, MIN_DUCK_SIZE, MAX_DUCK_SIZE));

  const [prevQrSizeProp, setPrevQrSizeProp] = useState(qrSizeProp);
  if (qrSizeProp !== prevQrSizeProp) {
    setPrevQrSizeProp(qrSizeProp);
    setQrSize(clampNumber(qrSizeProp, MIN_QR_SIZE, MAX_QR_SIZE));
  }

  const [prevDuckSizeProp, setPrevDuckSizeProp] = useState(duckSizeProp);
  if (duckSizeProp !== prevDuckSizeProp) {
    setPrevDuckSizeProp(duckSizeProp);
    setDuckSize(clampNumber(duckSizeProp, MIN_DUCK_SIZE, MAX_DUCK_SIZE));
  }

  const changeQrSize = (delta: number) => {
    const next = clampNumber(qrSize + delta, MIN_QR_SIZE, MAX_QR_SIZE);
    if (next === qrSize) return;
    setQrSize(next);
    onQrSizeChange?.(next);
  };

  const changeDuckSize = (delta: number) => {
    const next = clampNumber(duckSize + delta, MIN_DUCK_SIZE, MAX_DUCK_SIZE);
    if (next === duckSize) return;
    setDuckSize(next);
    onDuckSizeChange?.(next);
  };

  const [qrPos, setQrPos] = useState<QrPosition>(() =>
    clampPosition(normalizePosition(initialQrPosition), duckSize, qrSize)
  );
  const [dragging, setDragging] = useState(false);
  const posRef = useRef(qrPos);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const boundsRef = useRef({ duckSize, qrSize });
  const onChangeRef = useRef(onQrPositionChange);

  useEffect(() => {
    onChangeRef.current = onQrPositionChange;
  }, [onQrPositionChange]);

  useEffect(() => {
    boundsRef.current = { duckSize, qrSize };
    const current = posRef.current;
    const next = clampPosition(current, duckSize, qrSize);
    if (next.x !== current.x || next.y !== current.y) {
      posRef.current = next;
      setQrPos(next);
    }
  }, [duckSize, qrSize]);

  const initialX = initialQrPosition?.x;
  const initialY = initialQrPosition?.y;
  const lastInitial = useRef(`${initialX},${initialY}`);
  useEffect(() => {
    const key = `${initialX},${initialY}`;
    if (lastInitial.current === key) return;
    lastInitial.current = key;
    const next = clampPosition(normalizePosition({ x: initialX, y: initialY }), duckSize, qrSize);
    posRef.current = next;
    setQrPos(next);
  }, [initialX, initialY, duckSize, qrSize]);

  const handleGrant = (e: GestureResponderEvent) => {
    lastPointRef.current = { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY };
    setDragging(true);
  };

  const handleMove = (e: GestureResponderEvent) => {
    const last = lastPointRef.current;
    const size = boundsRef.current.duckSize;
    if (!last || size <= 0) return;
    const pageX = e.nativeEvent.pageX;
    const pageY = e.nativeEvent.pageY;
    lastPointRef.current = { x: pageX, y: pageY };
    const next = clampPosition(
      {
        x: posRef.current.x + (pageX - last.x) / size,
        y: posRef.current.y + (pageY - last.y) / size,
      },
      size,
      boundsRef.current.qrSize
    );
    posRef.current = next;
    setQrPos(next);
  };

  const handleEnd = () => {
    lastPointRef.current = null;
    setDragging(false);
    onChangeRef.current?.(posRef.current);
  };

  const cardSize = qrSize + QR_FRAME;
  const qrLeft = qrPos.x * duckSize - cardSize / 2;
  const qrTop = qrPos.y * duckSize - cardSize / 2;

  const stickerSquare = (
    <View
      style={[
        styles.sticker,
        {
          width: duckSize,
          height: duckSize,
          borderColor: dragging ? palette.accent : 'transparent',
        },
      ]}
    >
      <Image source={duckImage} style={styles.duck} resizeMode="contain" />

      {accessory.emoji ? (
        <Text style={styles.accessory} accessibilityLabel={accessory.name}>
          {accessory.emoji}
        </Text>
      ) : null}

      {showGuides && dragging ? (
        <>
          <View style={[styles.guideH, { top: qrPos.y * duckSize }]} />
          <View style={[styles.guideV, { left: qrPos.x * duckSize }]} />
        </>
      ) : null}

      <View
        style={[
          styles.qrWrap,
          {
            left: qrLeft,
            top: qrTop,
            transform: [{ scale: dragging ? 1.04 : 1 }],
          },
        ]}
        accessibilityLabel="QR code. Drag to place it on the duck."
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        onResponderTerminationRequest={() => false}
        onResponderGrant={handleGrant}
        onResponderMove={handleMove}
        onResponderRelease={handleEnd}
        onResponderTerminate={handleEnd}
      >
        <View
          style={[
            styles.qrCard,
            {
              backgroundColor: palette.qrBg,
              borderColor: dragging ? palette.accent : 'transparent',
            },
          ]}
        >
          <QRCode
            value={value}
            size={qrSize}
            backgroundColor={palette.qrBg}
            color={palette.qrFg}
          />
        </View>
        {dragging ? (
          <Text style={[styles.dragHint, { color: palette.accent }]}>
            Drag to place
          </Text>
        ) : null}
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      {captureRef ? (
        <ViewShot
          ref={captureRef}
          options={{
            format: 'png',
            quality: 1,
            result: Platform.OS === 'web' ? 'data-uri' : 'tmpfile',
          }}
        >
          {stickerSquare}
        </ViewShot>
      ) : (
        stickerSquare
      )}

      <Text style={[styles.duckName, { color: palette.accent }]}>
        {duck?.name ?? 'Classic Duck'}
      </Text>
      <Text style={styles.hint}>
        Drag the QR anywhere on the duck
      </Text>

      <View style={styles.controls}>
        <View style={styles.controlRow}>
          <Text style={styles.controlLabel}>QR Size</Text>
          <View style={styles.stepper}>
            <Pressable
              onPress={() => changeQrSize(-QR_SIZE_STEP)}
              disabled={qrSize <= MIN_QR_SIZE}
              style={[styles.stepBtn, qrSize <= MIN_QR_SIZE && styles.stepBtnDisabled]}
              accessibilityRole="button"
              accessibilityLabel="Make QR smaller"
            >
              <Text style={styles.stepBtnText}>−</Text>
            </Pressable>
            <Text style={styles.controlValue}>{qrSize}px</Text>
            <Pressable
              onPress={() => changeQrSize(QR_SIZE_STEP)}
              disabled={qrSize >= MAX_QR_SIZE}
              style={[styles.stepBtn, qrSize >= MAX_QR_SIZE && styles.stepBtnDisabled]}
              accessibilityRole="button"
              accessibilityLabel="Make QR bigger"
            >
              <Text style={styles.stepBtnText}>+</Text>
            </Pressable>
          </View>
        </View>
        <View style={styles.controlRow}>
          <Text style={styles.controlLabel}>Duck Size</Text>
          <View style={styles.stepper}>
            <Pressable
              onPress={() => changeDuckSize(-DUCK_SIZE_STEP)}
              disabled={duckSize <= MIN_DUCK_SIZE}
              style={[styles.stepBtn, duckSize <= MIN_DUCK_SIZE && styles.stepBtnDisabled]}
              accessibilityRole="button"
              accessibilityLabel="Make duck smaller"
            >
              <Text style={styles.stepBtnText}>−</Text>
            </Pressable>
            <Text style={styles.controlValue}>{duckSize}px</Text>
            <Pressable
              onPress={() => changeDuckSize(DUCK_SIZE_STEP)}
              disabled={duckSize >= MAX_DUCK_SIZE}
              style={[styles.stepBtn, duckSize >= MAX_DUCK_SIZE && styles.stepBtnDisabled]}
              accessibilityRole="button"
              accessibilityLabel="Make duck bigger"
            >
              <Text style={styles.stepBtnText}>+</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
  },
  sticker: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: 'transparent',
  },
  duck: {
    width: '100%',
    height: '100%',
  },
  accessory: {
    position: 'absolute',
    top: 10,
    right: 14,
    fontSize: 36,
    zIndex: 2,
  },
  qrWrap: {
    position: 'absolute',
    zIndex: 10,
    alignItems: 'center',
  },
  qrCard: {
    borderRadius: 10,
    padding: 5,
    borderWidth: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 6,
  },
  dragHint: {
    marginTop: 4,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  duckName: {
    marginTop: 10,
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  hint: {
    marginTop: 2,
    fontSize: 11,
    color: '#888',
  },
  controls: {
    marginTop: 12,
    gap: 8,
    alignItems: 'center',
  },
  controlRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  controlLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#aaa',
    minWidth: 68,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  stepBtn: {
    width: 30,
    height: 30,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1C1C1E',
  },
  stepBtnDisabled: {
    opacity: 0.4,
  },
  stepBtnText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
    lineHeight: 20,
  },
  controlValue: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
    minWidth: 42,
    textAlign: 'center',
  },
  guideH: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: 'rgba(255,184,0,0.35)',
  },
  guideV: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 1,
    backgroundColor: 'rgba(255,184,0,0.35)',
  },
});
