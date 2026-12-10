import { render, screen } from '@testing-library/react-native';
import { BlurView } from 'expo-blur';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useVideoPlayer, VideoView } from 'expo-video';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';

function MediaSample() {
  const player = useVideoPlayer('clip.mp4', (p) => {
    p.loop = true;
  });
  const opacity = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));
  return (
    <Animated.View style={animatedStyle} testID="animated">
      <BlurView testID="blur" intensity={10} />
      <LinearGradient testID="gradient" colors={['#000000', '#FFFFFF']} />
      <Image testID="image" source={{ uri: 'https://example.invalid/a.jpg' }} />
      <VideoView testID="video" player={player} />
      <Svg width={10} height={10} testID="svg">
        <Circle cx={5} cy={5} r={4} />
      </Svg>
    </Animated.View>
  );
}

describe('native UI module test setup', () => {
  it('renders Reanimated, blur, gradient, image, video and svg in Jest', async () => {
    await render(<MediaSample />);
    for (const id of ['animated', 'blur', 'gradient', 'image', 'video', 'svg']) {
      expect(screen.getByTestId(id)).toBeTruthy();
    }
  });
});
