import * as Notifications from 'expo-notifications';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export const requestPermissions = async () => {
  const { status } = await Notifications.requestPermissionsAsync();
  return status === 'granted';
};

export const scheduleHabitNotification = async (habit) => {
  if (!habit.reminder) return null;

  const [hour, minute] = habit.reminder.split(':').map(Number);

  // Cancela la anterior si existe
  if (habit.notificationId) {
    await Notifications.cancelScheduledNotificationAsync(habit.notificationId);
  }

  const id = await Notifications.scheduleNotificationAsync({
    content: {
      title: `${habit.emoji} ${habit.name}`,
      body: '¡No olvides tu hábito de hoy!',
    },
    trigger: {
      hour,
      minute,
      repeats: true,
    },
  });

  return id;
};

export const cancelHabitNotification = async (notificationId) => {
  if (notificationId) {
    await Notifications.cancelScheduledNotificationAsync(notificationId);
  }
};