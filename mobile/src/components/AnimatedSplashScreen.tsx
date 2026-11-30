import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  Easing,
  Image,
  StyleSheet,
  Text,
  View,
} from 'react-native';

interface AnimatedSplashScreenProps {
  isAppReady: boolean;
  onFinish: () => void;
}

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

export function AnimatedSplashScreen({ isAppReady, onFinish }: AnimatedSplashScreenProps) {
  const [minTimeElapsed, setMinTimeElapsed] = useState(false);
  const [isFadingOut, setIsFadingOut] = useState(false);

  // Animation values
  const containerOpacity = useRef(new Animated.Value(1)).current;
  const containerScale = useRef(new Animated.Value(1)).current;

  // Background glow expand
  const bgGlowScale = useRef(new Animated.Value(0.4)).current;
  const bgGlowOpacity = useRef(new Animated.Value(0)).current;

  // Modern halo pulse
  const haloScale = useRef(new Animated.Value(0.85)).current;
  const haloOpacity = useRef(new Animated.Value(0)).current;

  // Logo animation (fluid entry: scale & translate)
  const logoScale = useRef(new Animated.Value(0.7)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const logoTranslateY = useRef(new Animated.Value(16)).current;

  // Typography animation
  const titleOpacity = useRef(new Animated.Value(0)).current;
  const titleTranslateY = useRef(new Animated.Value(12)).current;

  const subtitleOpacity = useRef(new Animated.Value(0)).current;
  const subtitleTranslateY = useRef(new Animated.Value(10)).current;

  // Elegant subtle progress line
  const progressWidth = useRef(new Animated.Value(0)).current;
  const progressOpacity = useRef(new Animated.Value(0)).current;

  // Bottom badge animation
  const badgeOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // 1. Entrance orchestration: ultra smooth cubic ease-outs
    Animated.parallel([
      // Ambient background glow expands softly
      Animated.timing(bgGlowOpacity, {
        toValue: 0.85,
        duration: 900,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(bgGlowScale, {
        toValue: 1.25,
        duration: 1400,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),

      // Halo soft reveal
      Animated.timing(haloOpacity, {
        toValue: 0.35,
        duration: 800,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),

      // Logo entrance (fluid & polished spring)
      Animated.timing(logoOpacity, {
        toValue: 1,
        duration: 650,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(logoTranslateY, {
        toValue: 0,
        duration: 750,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.spring(logoScale, {
        toValue: 1,
        friction: 7,
        tension: 45,
        useNativeDriver: true,
      }),

      // Brand Title
      Animated.sequence([
        Animated.delay(260),
        Animated.parallel([
          Animated.timing(titleOpacity, {
            toValue: 1,
            duration: 500,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
          Animated.timing(titleTranslateY, {
            toValue: 0,
            duration: 500,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
        ]),
      ]),

      // Tagline
      Animated.sequence([
        Animated.delay(420),
        Animated.parallel([
          Animated.timing(subtitleOpacity, {
            toValue: 1,
            duration: 450,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
          Animated.timing(subtitleTranslateY, {
            toValue: 0,
            duration: 450,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
        ]),
      ]),

      // Progress line & badge
      Animated.sequence([
        Animated.delay(480),
        Animated.parallel([
          Animated.timing(progressOpacity, {
            toValue: 1,
            duration: 350,
            useNativeDriver: false, // width property
          }),
          Animated.timing(progressWidth, {
            toValue: 1,
            duration: 1200,
            easing: Easing.inOut(Easing.cubic),
            useNativeDriver: false,
          }),
          Animated.timing(badgeOpacity, {
            toValue: 1,
            duration: 500,
            easing: Easing.out(Easing.quad),
            useNativeDriver: true,
          }),
        ]),
      ]),
    ]).start();

    // Subtle rhythmic breathe loop for halo
    const breatheAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(haloScale, {
          toValue: 1.15,
          duration: 1200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(haloScale, {
          toValue: 0.95,
          duration: 1200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    breatheAnimation.start();

    const minTimer = setTimeout(() => {
      setMinTimeElapsed(true);
    }, 1800);

    return () => {
      clearTimeout(minTimer);
      breatheAnimation.stop();
    };
  }, []);

  // Graceful exit transition once data is ready
  useEffect(() => {
    if (!isAppReady || !minTimeElapsed || isFadingOut) return;

    setIsFadingOut(true);
    Animated.parallel([
      Animated.timing(containerOpacity, {
        toValue: 0,
        duration: 420,
        easing: Easing.inOut(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(containerScale, {
        toValue: 1.04,
        duration: 420,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
    ]).start(({ finished }) => {
      if (finished) {
        onFinish();
      }
    });
  }, [containerOpacity, containerScale, isAppReady, isFadingOut, minTimeElapsed, onFinish]);

  const animatedProgressWidth = progressWidth.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 110],
  });

  return (
    <Animated.View
      pointerEvents={isFadingOut ? 'none' : 'auto'}
      style={[
        styles.overlay,
        {
          opacity: containerOpacity,
          transform: [{ scale: containerScale }],
        },
      ]}
    >
      {/* Dynamic ambient organic gradient glows */}
      <Animated.View
        style={[
          styles.ambientTopGlow,
          {
            opacity: bgGlowOpacity,
            transform: [{ scale: bgGlowScale }],
          },
        ]}
      />
      <Animated.View
        style={[
          styles.ambientBottomGlow,
          {
            opacity: bgGlowOpacity,
            transform: [{ scale: bgGlowScale }],
          },
        ]}
      />

      <View style={styles.centerContainer}>
        {/* Soft breathing backlight halo */}
        <Animated.View
          style={[
            styles.haloRing,
            {
              opacity: haloOpacity,
              transform: [{ scale: haloScale }],
            },
          ]}
        />

        {/* Clean, borderless App Icon with gentle shadow */}
        <Animated.View
          style={[
            styles.logoContainer,
            {
              opacity: logoOpacity,
              transform: [
                { scale: logoScale },
                { translateY: logoTranslateY },
              ],
            },
          ]}
        >
          <Image
            source={require('../../assets/icon.png')}
            style={styles.logoImage}
            resizeMode="cover"
          />
        </Animated.View>

        {/* Brand Name Typography */}
        <Animated.View
          style={[
            styles.textBlock,
            {
              opacity: titleOpacity,
              transform: [{ translateY: titleTranslateY }],
            },
          ]}
        >
          <Text style={styles.brandTitle}>Khetivo</Text>
        </Animated.View>

        {/* Subtitle / Category */}
        <Animated.View
          style={[
            styles.subtitleBlock,
            {
              opacity: subtitleOpacity,
              transform: [{ translateY: subtitleTranslateY }],
            },
          ]}
        >
          <View style={styles.badgePill}>
            <View style={styles.badgeDot} />
            <Text style={styles.badgeText}>PRECISION AGRICULTURE OS</Text>
          </View>
        </Animated.View>

        {/* Minimalist sleek loading track */}
        <Animated.View style={[styles.progressTrack, { opacity: progressOpacity }]}>
          <Animated.View
            style={[
              styles.progressBar,
              {
                width: animatedProgressWidth,
              },
            ]}
          />
        </Animated.View>
      </View>

      {/* Clean bottom signature */}
      <Animated.View style={[styles.footer, { opacity: badgeOpacity }]}>
        <Text style={styles.footerBrand}>Built with pride for Indian Farmers</Text>
        <Text style={styles.footerNote}>v1.0 • Punjab &amp; Pan-India</Text>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 9999,
    backgroundColor: '#072E1E', // Rich, deep premium emerald green
    justifyContent: 'center',
    alignItems: 'center',
  },
  ambientTopGlow: {
    position: 'absolute',
    top: -SCREEN_HEIGHT * 0.12,
    width: SCREEN_WIDTH * 1.3,
    height: SCREEN_WIDTH * 1.3,
    borderRadius: (SCREEN_WIDTH * 1.3) / 2,
    backgroundColor: 'rgba(39, 132, 73, 0.22)', // Lush green tint
  },
  ambientBottomGlow: {
    position: 'absolute',
    bottom: -SCREEN_HEIGHT * 0.15,
    width: SCREEN_WIDTH * 1.1,
    height: SCREEN_WIDTH * 1.1,
    borderRadius: (SCREEN_WIDTH * 1.1) / 2,
    backgroundColor: 'rgba(249, 178, 27, 0.10)', // Subtle sunrise gold glow
  },
  centerContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  haloRing: {
    position: 'absolute',
    width: 170,
    height: 170,
    borderRadius: 85,
    backgroundColor: '#278449',
    filter: 'blur(30px)',
  },
  logoContainer: {
    width: 112,
    height: 112,
    borderRadius: 26,
    overflow: 'hidden',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.35,
    shadowRadius: 22,
    elevation: 14,
    backgroundColor: '#0C4B32',
  },
  logoImage: {
    width: '100%',
    height: '100%',
  },
  textBlock: {
    marginTop: 22,
    alignItems: 'center',
  },
  brandTitle: {
    fontSize: 34,
    fontWeight: '800',
    letterSpacing: -0.5,
    color: '#FFFFFF',
    fontFamily: 'System',
  },
  subtitleBlock: {
    marginTop: 8,
    alignItems: 'center',
  },
  badgePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
  },
  badgeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#F9B21B', // Golden accent
  },
  badgeText: {
    fontSize: 10.5,
    fontWeight: '700',
    letterSpacing: 1.2,
    color: '#E2F0E7',
  },
  progressTrack: {
    width: 110,
    height: 3,
    borderRadius: 2,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    marginTop: 32,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    borderRadius: 2,
    backgroundColor: '#F9B21B',
  },
  footer: {
    position: 'absolute',
    bottom: 40,
    alignItems: 'center',
    gap: 3,
  },
  footerBrand: {
    fontSize: 12,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.8)',
    letterSpacing: 0.2,
  },
  footerNote: {
    fontSize: 10,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.45)',
    letterSpacing: 0.4,
  },
});
