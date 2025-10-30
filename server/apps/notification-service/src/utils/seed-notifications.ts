import { Model } from 'mongoose';
import { Notification, NotificationStatus, NotificationPriority } from '../entities/notification.entity';

export async function seedSampleNotifications(notificationModel: Model<Notification>) {
    // Check if notifications already exist
    const existingCount = await notificationModel.countDocuments();
    if (existingCount > 0) {
        console.log('Notifications already exist, skipping seed');
        return;
    }

    const sampleNotifications = [
        {
            userId: 'current-user', // Placeholder user ID
            type: 'system',
            title: 'Welcome to Agricultural Resource Management',
            message: 'Your farm management system is ready to use. Start by adding your first field or equipment.',
            priority: NotificationPriority.MEDIUM,
            status: NotificationStatus.PENDING,
            channel: 'web',
            read: false,
            data: {
                action: 'welcome',
                redirectUrl: '/dashboard'
            }
        },
        {
            userId: 'current-user',
            type: 'maintenance',
            title: 'Equipment Maintenance Reminder',
            message: 'Your John Deere Tractor is due for scheduled maintenance in 5 days.',
            priority: NotificationPriority.HIGH,
            status: NotificationStatus.PENDING,
            channel: 'web',
            read: false,
            data: {
                equipmentId: 'john-deere-tractor',
                maintenanceType: 'scheduled',
                dueDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000) // 5 days from now
            }
        },
        {
            userId: 'current-user',
            type: 'weather',
            title: 'Weather Alert',
            message: 'Heavy rain expected tomorrow. Consider postponing field operations.',
            priority: NotificationPriority.HIGH,
            status: NotificationStatus.PENDING,
            channel: 'web',
            read: false,
            data: {
                weatherType: 'rain',
                severity: 'heavy',
                date: new Date(Date.now() + 24 * 60 * 60 * 1000) // Tomorrow
            }
        },
        {
            userId: 'current-user',
            type: 'inventory',
            title: 'Low Stock Alert',
            message: 'Corn seeds inventory is running low. Current stock: 50 kg',
            priority: NotificationPriority.MEDIUM,
            status: NotificationStatus.PENDING,
            channel: 'web',
            read: false,
            data: {
                itemName: 'Corn Seeds',
                currentStock: 50,
                unit: 'kg',
                threshold: 100
            }
        },
        {
            userId: 'current-user',
            type: 'task',
            title: 'Task Reminder',
            message: 'Watering scheduled for Field #1 tomorrow at 6:00 AM',
            priority: NotificationPriority.LOW,
            status: NotificationStatus.PENDING,
            channel: 'web',
            read: true, // This one is already read
            data: {
                taskType: 'watering',
                fieldId: 'field-1',
                scheduledTime: new Date(Date.now() + 24 * 60 * 60 * 1000 + 6 * 60 * 60 * 1000) // Tomorrow 6 AM
            }
        }
    ];

    try {
        await notificationModel.insertMany(sampleNotifications);
        console.log(`✅ Successfully seeded ${sampleNotifications.length} sample notifications`);
    } catch (error) {
        console.error('❌ Error seeding notifications:', error);
    }
}
