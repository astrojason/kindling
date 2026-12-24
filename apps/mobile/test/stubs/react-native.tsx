/** DOM stand-ins for the parts of React Native the app uses, so components render under react-dom. */
import { createElement, type ReactNode } from "react";
import { vi } from "vitest";

type Props = Record<string, unknown> & { children?: ReactNode };

function a11y({ accessibilityLabel, accessibilityRole, accessibilityState }: Props) {
  const state = accessibilityState as { selected?: boolean } | undefined;
  return {
    "aria-label": accessibilityLabel as string | undefined,
    role: accessibilityRole as string | undefined,
    "aria-selected": state?.selected,
  };
}

const box = (tag: string) =>
  function Box(props: Props) {
    return createElement(tag, a11y(props), props.children);
  };

export const View = box("div");
export const ScrollView = box("div");
export const KeyboardAvoidingView = box("div");

export function Text(props: Props) {
  const onPress = props.onPress as (() => void) | undefined;
  return (
    <span {...a11y(props)} onClick={onPress} data-press={onPress ? "" : undefined}>
      {props.children}
    </span>
  );
}

export function Pressable(props: Props) {
  const children = props.children as ReactNode | ((state: { pressed: boolean }) => ReactNode);
  return (
    <button {...a11y(props)} type="button" disabled={props.disabled as boolean | undefined} onClick={props.onPress as () => void}>
      {typeof children === "function" ? children({ pressed: false }) : children}
    </button>
  );
}

export function TextInput(props: Props) {
  return (
    <input
      aria-label={(props.accessibilityLabel ?? props.placeholder) as string}
      value={(props.value as string) ?? ""}
      disabled={props.editable === false}
      onChange={(e) => (props.onChangeText as ((text: string) => void) | undefined)?.(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === "Enter") (props.onSubmitEditing as (() => void) | undefined)?.();
      }}
    />
  );
}

export function Switch(props: Props) {
  return (
    <input
      type="checkbox"
      aria-label={props.accessibilityLabel as string}
      checked={!!props.value}
      disabled={props.disabled as boolean | undefined}
      onChange={(e) => (props.onValueChange as (value: boolean) => void)(e.target.checked)}
    />
  );
}

export function Modal(props: Props) {
  return props.visible === false ? null : <div role="dialog">{props.children}</div>;
}

export function ActivityIndicator() {
  return <span role="progressbar" />;
}

export function Image(props: Props) {
  return <img alt={(props.accessibilityLabel as string) ?? ""} />;
}

export const StyleSheet = {
  create: <T,>(styles: T) => styles,
  hairlineWidth: 1,
  absoluteFill: {},
  absoluteFillObject: {},
};

export const Platform = { OS: "ios", isPad: false, select: <T,>(options: { ios?: T; default?: T }) => options.ios ?? options.default };

interface AlertButton {
  text: string;
  style?: string;
  onPress?: () => void;
}

export const Alert = { alert: vi.fn<(title: string, message?: string, buttons?: AlertButton[]) => void>() };

/** Taps a button of the most recent native dialog. */
export function pressAlert(text: string) {
  const buttons = Alert.alert.mock.lastCall?.[2] ?? [];
  const button = buttons.find((b) => b.text === text);
  if (!button) throw new Error(`The dialog has no “${text}” button`);
  button.onPress?.();
}

const listeners = { url: new Set<(event: { url: string }) => void>(), appState: new Set<(state: string) => void>() };

export const Linking = {
  openURL: vi.fn(async (_url: string) => {}),
  getInitialURL: vi.fn(async (): Promise<string | null> => null),
  addEventListener: (_type: "url", listener: (event: { url: string }) => void) => {
    listeners.url.add(listener);
    return { remove: () => listeners.url.delete(listener) };
  },
};

export const AppState = {
  currentState: "active",
  addEventListener: (_type: "change", listener: (state: string) => void) => {
    listeners.appState.add(listener);
    return { remove: () => listeners.appState.delete(listener) };
  },
};

export const emitUrl = (url: string) => listeners.url.forEach((listener) => listener({ url }));
export const emitAppState = (state: string) => listeners.appState.forEach((listener) => listener(state));

export const Share = { share: vi.fn(async (_content: unknown) => ({ action: "sharedAction" })) };

const screen = { width: 390, height: 844, scale: 3, fontScale: 1 };
export const useWindowDimensions = () => screen;
export const setWindow = (width: number, height: number) => Object.assign(screen, { width, height });
export const useColorScheme = () => "light";

class Value {
  constructor(public value: number) {}
  setValue(value: number) {
    this.value = value;
  }
  interpolate() {
    return this.value;
  }
}
const animation = { start: (done?: () => void) => done?.(), stop: () => {} };
export const Animated = { Value, View, Text, timing: () => animation, spring: () => animation, loop: () => animation, sequence: () => animation };

export function resetNative() {
  Alert.alert.mockReset();
  Linking.openURL.mockReset().mockImplementation(async () => {});
  Linking.getInitialURL.mockReset().mockResolvedValue(null);
  Share.share.mockReset().mockResolvedValue({ action: "sharedAction" });
  Platform.isPad = false;
  Platform.OS = "ios";
  setWindow(390, 844);
  listeners.url.clear();
  listeners.appState.clear();
}
