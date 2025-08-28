import React from 'react';
import { View, Text, StyleSheet, SafeAreaView, Image, Dimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Path, Rect, Circle, Polygon } from 'react-native-svg';
import { useTheme } from '../context/ThemeContext';
import Button from '../components/Button';

const { width, height } = Dimensions.get('window');

// Business-themed illustration component
const BusinessIllustration = ({ size = 200 }) => {
  return (
    <View style={[styles.illustrationContainer, { width: size, height: size * 0.6 }]}>
      <Svg width={size} height={size * 0.6} viewBox="0 0 400 240">
        {/* Background buildings */}
        <Rect x="50" y="100" width="60" height="100" fill="#4a5568" rx="4" />
        <Rect x="120" y="80" width="50" height="120" fill="#2d3748" rx="4" />
        <Rect x="180" y="90" width="70" height="110" fill="#4a5568" rx="4" />
        <Rect x="260" y="70" width="55" height="130" fill="#2d3748" rx="4" />
        <Rect x="325" y="95" width="45" height="105" fill="#4a5568" rx="4" />
        
        {/* Building windows */}
        <Rect x="60" y="110" width="8" height="12" fill="#90d193" />
        <Rect x="75" y="110" width="8" height="12" fill="#90d193" />
        <Rect x="90" y="110" width="8" height="12" fill="#90d193" />
        <Rect x="60" y="130" width="8" height="12" fill="#90d193" />
        <Rect x="75" y="130" width="8" height="12" fill="#90d193" />
        <Rect x="90" y="130" width="8" height="12" fill="#90d193" />
        
        <Rect x="130" y="95" width="8" height="12" fill="#90d193" />
        <Rect x="145" y="95" width="8" height="12" fill="#90d193" />
        <Rect x="130" y="115" width="8" height="12" fill="#90d193" />
        <Rect x="145" y="115" width="8" height="12" fill="#90d193" />
        
        {/* Main office building */}
        <Rect x="150" y="120" width="100" height="80" fill="#ffffff" rx="8" />
        <Rect x="155" y="125" width="90" height="70" fill="#f7fafc" rx="4" />
        
        {/* Office building details */}
        <Rect x="165" y="135" width="15" height="20" fill="#90d193" />
        <Rect x="185" y="135" width="15" height="20" fill="#e2e8f0" />
        <Rect x="205" y="135" width="15" height="20" fill="#90d193" />
        <Rect x="225" y="135" width="15" height="20" fill="#e2e8f0" />
        
        <Rect x="165" y="160" width="15" height="20" fill="#e2e8f0" />
        <Rect x="185" y="160" width="15" height="20" fill="#90d193" />
        <Rect x="205" y="160" width="15" height="20" fill="#e2e8f0" />
        <Rect x="225" y="160" width="15" height="20" fill="#90d193" />
        
        {/* Office door */}
        <Rect x="190" y="175" width="20" height="25" fill="#4a5568" rx="2" />
        <Circle cx="205" cy="187" r="1" fill="#90d193" />
        
        {/* Factory/warehouse */}
        <Polygon points="280,140 320,120 360,140 360,200 280,200" fill="#e2e8f0" />
        <Rect x="285" y="145" width="70" height="55" fill="#ffffff" />
        <Rect x="290" y="150" width="25" height="25" fill="#90d193" />
        <Rect x="320" y="150" width="25" height="25" fill="#90d193" />
        <Rect x="290" y="180" width="60" height="15" fill="#4a5568" />
        
        {/* Delivery truck */}
        <Rect x="70" y="180" width="50" height="20" fill="#90d193" rx="4" />
        <Rect x="75" y="175" width="20" height="10" fill="#ffffff" rx="2" />
        <Circle cx="80" cy="205" r="8" fill="#2d3748" />
        <Circle cx="110" cy="205" r="8" fill="#2d3748" />
        <Circle cx="80" cy="205" r="5" fill="#e2e8f0" />
        <Circle cx="110" cy="205" r="5" fill="#e2e8f0" />
        
        {/* Documents/invoices floating */}
        <Rect x="30" y="60" width="20" height="25" fill="#ffffff" rx="2" stroke="#90d193" strokeWidth="1" />
        <Path d="M35 70 L45 70 M35 75 L45 75 M35 80 L40 80" stroke="#90d193" strokeWidth="1" />
        
        <Rect x="320" y="40" width="20" height="25" fill="#ffffff" rx="2" stroke="#90d193" strokeWidth="1" />
        <Path d="M325 50 L335 50 M325 55 L335 55 M325 60 L330 60" stroke="#90d193" strokeWidth="1" />
        
        {/* Money/profit symbols */}
        <Circle cx="60" cy="40" r="12" fill="#90d193" />
        <Text x="60" y="45" textAnchor="middle" fill="#ffffff" fontSize="12" fontWeight="bold">$</Text>
        
        <Circle cx="350" cy="30" r="12" fill="#90d193" />
        <Text x="350" y="35" textAnchor="middle" fill="#ffffff" fontSize="12" fontWeight="bold">$</Text>
        
        {/* Growth arrow */}
        <Path d="M300 50 L320 30 L315 35 M320 30 L325 35" stroke="#90d193" strokeWidth="3" fill="none" />
        
        {/* Ground/base */}
        <Rect x="0" y="200" width="400" height="40" fill="#68d391" opacity="0.3" />
      </Svg>
    </View>
  );
};

// Cloud components
const Cloud = ({ style, size = 1 }) => (
  <View style={[styles.cloud, style]}>
    <Svg width={60 * size} height={30 * size} viewBox="0 0 60 30">
      <Path
        d="M15 20 Q10 15 15 10 Q20 5 30 10 Q40 5 45 10 Q50 15 45 20 Z"
        fill="rgba(255, 255, 255, 0.8)"
      />
    </Svg>
  </View>
);

const WelcomeScreen = ({ navigation }) => {
  const { colors, typography, spacing } = useTheme();

  const handleGetStarted = () => {
    navigation.navigate('Login');
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: '#90d193' }]}>
      {/* Decorative clouds */}
      <Cloud style={styles.cloud1} size={0.8} />
      <Cloud style={styles.cloud2} size={1.2} />
      <Cloud style={styles.cloud3} size={0.6} />
      <Cloud style={styles.cloud4} size={1} />
      
      <View style={styles.content}>
        {/* Logo Section */}
        <View style={styles.logoSection}>
          <View style={styles.logoContainer}>
            <Image 
              source={require('../../logo.png')} 
              style={styles.logoImage}
              resizeMode="contain"
            />
            <Text style={styles.appName}>SME APP</Text>
          </View>
        </View>

        {/* Illustration Section */}
        <View style={styles.illustrationSection}>
          <BusinessIllustration size={width * 0.8} />
        </View>

        {/* Content Section */}
        <View style={styles.messageSection}>
          <Text style={styles.welcomeTitle}>
            The Best APP for{'\n'}Small Medium Enterprises
          </Text>
          
          <Text style={styles.welcomeDescription}>
            Do your Invoices, Quotes, Business Finances,{'\n'}
            Analytics and many more in just one App
          </Text>
        </View>

        {/* Action Button */}
        <View style={styles.buttonSection}>
          <Button
            title="Let's start"
            onPress={handleGetStarted}
            size="large"
            style={styles.startButton}
          />
          
          {/* Page indicator */}
          <View style={styles.pageIndicator}>
            <View style={[styles.indicator, styles.activeIndicator]} />
            <View style={styles.indicator} />
            <View style={styles.indicator} />
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    position: 'relative',
  },
  content: {
    flex: 1,
    paddingHorizontal: 32,
    paddingTop: 60,
    paddingBottom: 40,
  },
  
  // Clouds
  cloud: {
    position: 'absolute',
  },
  cloud1: {
    top: 80,
    left: 20,
  },
  cloud2: {
    top: 120,
    right: 30,
  },
  cloud3: {
    top: 160,
    left: width * 0.7,
  },
  cloud4: {
    top: 200,
    left: 40,
  },
  
  // Logo section
  logoSection: {
    alignItems: 'flex-start',
    marginBottom: 20,
  },
  logoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  logoImage: {
    width: 49, // 35 * 1.4 = 49
    height: 49, // 35 * 1.4 = 49
    marginRight: 12,
  },
  appName: {
    fontSize: 32,
    fontWeight: '900',
    color: '#2d3748',
    letterSpacing: 1,
  },
  
  // Illustration section
  illustrationSection: {
    alignItems: 'center',
    marginVertical: 20,
    flex: 1,
    justifyContent: 'center',
  },
  illustrationContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  
  // Message section
  messageSection: {
    alignItems: 'flex-start',
    marginBottom: 30,
  },
  welcomeTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#2d3748',
    lineHeight: 34,
    marginBottom: 16,
  },
  welcomeDescription: {
    fontSize: 16,
    color: '#4a5568',
    lineHeight: 24,
    opacity: 0.8,
  },
  
  // Button section
  buttonSection: {
    alignItems: 'center',
  },
  startButton: {
    width: '100%',
    backgroundColor: '#2d3748',
    borderRadius: 25,
    paddingVertical: 16,
    marginBottom: 20,
  },
  
  // Page indicator
  pageIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  indicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.4)',
  },
  activeIndicator: {
    backgroundColor: '#2d3748',
    width: 24,
  },
});

export default WelcomeScreen; 