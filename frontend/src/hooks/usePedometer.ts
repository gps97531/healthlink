import { useState, useEffect, useCallback } from 'react';
import { Platform } from 'react-native';
import { Pedometer } from 'expo-sensors';

interface PedometerData {
  steps: number;
  isAvailable: boolean;
  hasPermission: boolean;
  isTracking: boolean;
  error: string | null;
}

export const usePedometer = () => {
  const [data, setData] = useState<PedometerData>({
    steps: 0,
    isAvailable: false,
    hasPermission: false,
    isTracking: false,
    error: null,
  });

  const checkAvailability = useCallback(async () => {
    try {
      const available = await Pedometer.isAvailableAsync();
      setData((prev) => ({ ...prev, isAvailable: available }));
      return available;
    } catch (error) {
      setData((prev) => ({ ...prev, error: 'Failed to check pedometer availability' }));
      return false;
    }
  }, []);

  const requestPermission = useCallback(async () => {
    try {
      const { status } = await Pedometer.requestPermissionsAsync();
      const granted = status === 'granted';
      setData((prev) => ({ ...prev, hasPermission: granted }));
      return granted;
    } catch (error) {
      setData((prev) => ({ ...prev, error: 'Failed to request permissions' }));
      return false;
    }
  }, []);

  const getTodaySteps = useCallback(async () => {
    if (!data.isAvailable || !data.hasPermission) return;

    try {
      const start = new Date();
      start.setHours(0, 0, 0, 0);
      const end = new Date();

      const result = await Pedometer.getStepCountAsync(start, end);
      setData((prev) => ({ ...prev, steps: result.steps }));
      return result.steps;
    } catch (error) {
      // On web or simulator, this will fail - that's okay
      console.log('Pedometer not available on this device');
      return 0;
    }
  }, [data.isAvailable, data.hasPermission]);

  const startTracking = useCallback(() => {
    if (!data.isAvailable || !data.hasPermission) return null;

    const subscription = Pedometer.watchStepCount((result) => {
      setData((prev) => ({
        ...prev,
        steps: prev.steps + result.steps,
        isTracking: true,
      }));
    });

    setData((prev) => ({ ...prev, isTracking: true }));
    return subscription;
  }, [data.isAvailable, data.hasPermission]);

  const initialize = useCallback(async () => {
    const available = await checkAvailability();
    if (!available) {
      // Set mock data for web/simulator
      if (Platform.OS === 'web') {
        setData((prev) => ({
          ...prev,
          isAvailable: false,
          hasPermission: false,
          error: 'Pedometer not available on web. Use physical device.',
        }));
      }
      return;
    }

    const hasPermission = await requestPermission();
    if (hasPermission) {
      await getTodaySteps();
    }
  }, [checkAvailability, requestPermission, getTodaySteps]);

  useEffect(() => {
    initialize();
  }, []);

  return {
    ...data,
    initialize,
    getTodaySteps,
    startTracking,
    requestPermission,
  };
};

export default usePedometer;
