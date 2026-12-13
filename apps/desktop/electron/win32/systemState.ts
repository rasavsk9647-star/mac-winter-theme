import koffi from 'koffi';

const shell32 = koffi.load('shell32.dll');
const kernel32 = koffi.load('kernel32.dll');

const SYSTEM_POWER_STATUS = koffi.struct('SYSTEM_POWER_STATUS', {
  ACLineStatus: 'uint8',
  BatteryFlag: 'uint8',
  BatteryLifePercent: 'uint8',
  SystemStatusFlag: 'uint8',
  BatteryLifeTime: 'uint32',
  BatteryFullLifeTime: 'uint32',
});

const SHQueryUserNotificationState = shell32.func(
  'int32_t __stdcall SHQueryUserNotificationState(_Out_ int32_t *pquns)'
);
const GetSystemPowerStatus = kernel32.func(
  'bool __stdcall GetSystemPowerStatus(_Out_ SYSTEM_POWER_STATUS *lpSystemPowerStatus)'
);

// QUNS_RUNNING_D3D_FULL_SCREEN = 3, QUNS_PRESENTATION_MODE = 4
const QUNS_RUNNING_D3D_FULL_SCREEN = 3;
const QUNS_PRESENTATION_MODE = 4;

export interface SystemState {
  isFullscreenApp: boolean;
  onBattery: boolean;
  batteryPercent: number;
}

export function getSystemState(): SystemState {
  let isFullscreenApp = false;
  try {
    const stateOut = [0];
    const hr = SHQueryUserNotificationState(stateOut);
    if (hr === 0) {
      isFullscreenApp =
        stateOut[0] === QUNS_RUNNING_D3D_FULL_SCREEN || stateOut[0] === QUNS_PRESENTATION_MODE;
    }
  } catch {
    isFullscreenApp = false;
  }

  let onBattery = false;
  let batteryPercent = 100;
  try {
    const power = {
      ACLineStatus: 1,
      BatteryFlag: 0,
      BatteryLifePercent: 100,
      SystemStatusFlag: 0,
      BatteryLifeTime: 0,
      BatteryFullLifeTime: 0,
    };
    if (GetSystemPowerStatus(power)) {
      onBattery = power.ACLineStatus === 0;
      batteryPercent = power.BatteryLifePercent <= 100 ? power.BatteryLifePercent : 100;
    }
  } catch {
    onBattery = false;
  }

  return { isFullscreenApp, onBattery, batteryPercent };
}
