import Svg, { Path } from 'react-native-svg';

export function GosoLogo({ size = 84 }: { size?: number }) {
  return (
    <Svg
      accessibilityLabel="Goso Play logo"
      width={size}
      height={size}
      viewBox="180 180 664 664">
      <Path
        d="M710 314 A280 280 0 1 0 792 512 L665 512"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth={72}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M448 410 L448 614 L592 512 Z"
        fill="#FBBF24"
        stroke="#FBBF24"
        strokeWidth={30}
        strokeLinejoin="round"
      />
    </Svg>
  );
}
