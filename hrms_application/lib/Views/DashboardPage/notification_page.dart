import 'package:material_ui/material_ui.dart';

import '../../Shared/app_preferences.dart';
import '../../Shared/app_colors.dart';

class NotificationPage extends StatefulWidget {
  const NotificationPage({super.key, required this.onBack});

  final VoidCallback onBack;

  @override
  State<NotificationPage> createState() => _NotificationPageState();
}

class _NotificationPageState extends State<NotificationPage> {
  final TextEditingController _searchController = TextEditingController();
  bool _showUnreadOnly = false;

  final List<_NotificationItem> _items = [
    _NotificationItem(
      group: 'Today',
      title: 'Attendance reminder',
      message: 'Your workday is scheduled to start at 9:00 AM.',
      details: 'Your workday is scheduled to start at 9:00 AM. Please arrive on time and clock in through the app when you begin your shift.',
      time: '2 mins ago',
      icon: Icons.access_time_rounded,
      color: brandBlue,
      unread: true,
    ),
    _NotificationItem(
      group: 'Today',
      title: 'Leave request update',
      message: 'Your leave request has a new update.',
      details: 'There is an update to your leave request. Open the Leave section in your workspace to review its latest status and dates.',
      time: '30 mins ago',
      icon: Icons.event_available_outlined,
      color: const Color(0xFF13A887),
      unread: true,
    ),
    _NotificationItem(
      group: 'Today',
      title: 'Team meeting reminder',
      message: 'The weekly team meeting starts at 10:30 AM.',
      details: 'The weekly team meeting starts at 10:30 AM today. Check your team calendar for the meeting room and agenda.',
      time: '1 hour ago',
      icon: Icons.groups_outlined,
      color: const Color(0xFF8B83D8),
      unread: true,
    ),
    _NotificationItem(
      group: 'Today',
      title: 'Clock-in recorded',
      message: 'Your attendance was recorded at 9:02 AM.',
      details: 'Your clock-in was recorded at 9:02 AM today. This entry is a preview record in the app.',
      time: '2 hours ago',
      icon: Icons.login_rounded,
      color: brandBlue,
      unread: false,
    ),
    _NotificationItem(
      group: 'Yesterday',
      title: 'Payslip is ready',
      message: 'Your December payslip is available to view.',
      details: 'Your payslip for December 2026 is ready. You can review your salary details from the Payslip section in your workspace.',
      time: '1 day ago',
      icon: Icons.payments_outlined,
      color: const Color(0xFFE4AA2E),
      unread: true,
    ),
    _NotificationItem(
      group: 'Yesterday',
      title: 'Leave request approved',
      message: 'Your leave request for next week was approved.',
      details: 'Your leave request for next week has been approved. Review the Leave section for the approved dates.',
      time: '5 hours ago',
      icon: Icons.task_alt_rounded,
      color: const Color(0xFF13A887),
      unread: true,
    ),
    _NotificationItem(
      group: 'Yesterday',
      title: 'Company announcement',
      message: 'There is a new update from your HR team.',
      details: 'Your HR team has shared a new company announcement. Visit the workspace to read the complete update.',
      time: '1 day ago',
      icon: Icons.campaign_outlined,
      color: const Color(0xFF8B83D8),
      unread: false,
    ),
    _NotificationItem(
      group: 'Monday, December 21, 2026',
      title: 'Profile information updated',
      message: 'Your profile details were updated successfully.',
      details: 'Your employee profile information has been updated successfully. Review your profile to make sure the details are correct.',
      time: '2 days ago',
      icon: Icons.person_outline_rounded,
      color: const Color(0xFF13A887),
      unread: false,
    ),
    _NotificationItem(
      group: 'Monday, December 21, 2026',
      title: 'Benefits guide updated',
      message: 'The employee benefits guide is now available.',
      details: 'The employee benefits guide has been updated. Open the HR workspace to review the latest information.',
      time: '2 days ago',
      icon: Icons.menu_book_outlined,
      color: const Color(0xFF5788DE),
      unread: false,
    ),
  ];

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  List<_NotificationItem> get _visibleItems {
    final query = _searchController.text.trim().toLowerCase();
    return _items.where((item) {
      final matchesFilter = !_showUnreadOnly || item.unread;
      final matchesQuery =
          query.isEmpty ||
          item.title.toLowerCase().contains(query) ||
          item.message.toLowerCase().contains(query) ||
          AppPreferences.instance
              .text(item.title)
              .toLowerCase()
              .contains(query) ||
          AppPreferences.instance
              .text(item.message)
              .toLowerCase()
              .contains(query);
      return matchesFilter && matchesQuery;
    }).toList();
  }

  @override
  Widget build(BuildContext context) {
    final visibleItems = _visibleItems;
    final groupedItems = <String, List<_NotificationItem>>{};
    for (final item in visibleItems) {
      groupedItems.putIfAbsent(item.group, () => []).add(item);
    }

    return ListView(
      padding: const EdgeInsets.fromLTRB(18, 10, 18, 150),
      children: [
        _buildTopBar(),
        const SizedBox(height: 14),
        _buildSearchField(),
        const SizedBox(height: 10),
        _buildFilters(),
        if (visibleItems.isEmpty)
          _buildEmptyState()
        else
          for (final group in groupedItems.entries) ...[
            Padding(
              padding: const EdgeInsets.only(top: 16, bottom: 8),
              child: Text(
                AppPreferences.instance.text(group.key),
                style: const TextStyle(
                  color: Color(0xFF66748A),
                  fontSize: 13,
                  fontWeight: FontWeight.w600,
                ),
              ),
            ),
            for (final item in group.value) _buildNotificationRow(item),
          ],
      ],
    );
  }

  Widget _buildTopBar() => SizedBox(
    height: 46,
    child: Row(
      children: [
        IconButton(
          onPressed: widget.onBack,
          tooltip: AppPreferences.instance.text('Back'),
          padding: EdgeInsets.zero,
          constraints: const BoxConstraints.tightFor(width: 40, height: 40),
          icon: const Icon(Icons.arrow_back_rounded, size: 20),
          style: IconButton.styleFrom(
            foregroundColor: Theme.of(context).colorScheme.onSurfaceVariant,
          ),
        ),
        Expanded(
          child: Center(
            child: Text(
              AppPreferences.instance.text('Notifications'),
              style: TextStyle(
                color: Theme.of(context).colorScheme.onSurface,
                fontSize: 16,
                fontWeight: FontWeight.w500,
              ),
            ),
          ),
        ),
        const SizedBox(width: 40),
      ],
    ),
  );

  Widget _buildSearchField() {
    final colors = Theme.of(context).colorScheme;
    return Container(
      height: 46,
      padding: const EdgeInsets.symmetric(horizontal: 10),
      decoration: BoxDecoration(
        color: colors.surfaceContainerHighest,
        borderRadius: BorderRadius.circular(30),
      ),
      child: Row(
        children: [
          Icon(Icons.search_rounded, color: colors.onSurfaceVariant, size: 17),
          const SizedBox(width: 6),
          Expanded(
            child: TextField(
              controller: _searchController,
              onChanged: (_) => setState(() {}),
              style: TextStyle(fontSize: 13, color: colors.onSurface),
              decoration: InputDecoration(
                hintText: AppPreferences.instance.text('Search'),
                hintStyle: TextStyle(
                  color: colors.onSurfaceVariant,
                  fontSize: 13,
                ),
                border: InputBorder.none,
                isDense: true,
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildFilters() {
    final unreadCount = _items.where((item) => item.unread).length;

    return Row(
      children: [
        _FilterChip(
          label: AppPreferences.instance.text('All'),
          count: _items.length,
          selected: !_showUnreadOnly,
          onTap: () => setState(() => _showUnreadOnly = false),
        ),
        const SizedBox(width: 6),
        _FilterChip(
          label: AppPreferences.instance.text('Unread'),
          count: unreadCount,
          selected: _showUnreadOnly,
          onTap: () => setState(() => _showUnreadOnly = true),
        ),
        const Spacer(),
        TextButton(
          onPressed: unreadCount == 0
              ? null
              : () => setState(() {
                  for (final item in _items) {
                    item.unread = false;
                  }
                }),
          style: TextButton.styleFrom(
            padding: const EdgeInsets.symmetric(horizontal: 2),
            minimumSize: const Size(0, 30),
            tapTargetSize: MaterialTapTargetSize.shrinkWrap,
          ),
          child: Text(
            AppPreferences.instance.text('Mark all as read'),
            style: const TextStyle(fontSize: 12, color: brandBlue),
          ),
        ),
      ],
    );
  }

  Widget _buildNotificationRow(_NotificationItem item) {
    final colors = Theme.of(context).colorScheme;
    return InkWell(
      onTap: () {
        setState(() => item.unread = false);
        showModalBottomSheet<void>(
          context: context,
          useSafeArea: true,
          isScrollControlled: true,
          backgroundColor: Colors.transparent,
          builder: (context) => _NotificationDetailsSheet(item: item),
        );
      },
      borderRadius: BorderRadius.circular(15),
      child: Container(
        margin: const EdgeInsets.only(bottom: 10),
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 12),
        decoration: BoxDecoration(
          color: colors.surface,
          borderRadius: BorderRadius.circular(15),
          border: Border.all(
            color: colors.outlineVariant.withValues(alpha: .7),
          ),
          boxShadow: [
            BoxShadow(
              color: brandNavy.withValues(alpha: .035),
              blurRadius: 10,
              offset: const Offset(0, 3),
            ),
          ],
        ),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.center,
          children: [
            Container(
              width: 44,
              height: 44,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                color: item.color.withValues(alpha: .13),
              ),
              child: Icon(item.icon, color: item.color, size: 21),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    AppPreferences.instance.text(item.title),
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: TextStyle(
                      color: item.unread
                          ? colors.onSurface
                          : colors.onSurfaceVariant,
                      fontSize: 14,
                      fontWeight: item.unread
                          ? FontWeight.w600
                          : FontWeight.w500,
                    ),
                  ),
                  const SizedBox(height: 5),
                  Text(
                    AppPreferences.instance.text(item.message),
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                    style: TextStyle(
                      color: colors.onSurfaceVariant,
                      fontSize: 12,
                      height: 1.3,
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(width: 10),
            Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.end,
              children: [
                if (item.unread)
                  Container(
                    width: 7,
                    height: 7,
                    decoration: const BoxDecoration(
                      color: brandBlue,
                      shape: BoxShape.circle,
                    ),
                  )
                else
                  const SizedBox(height: 7),
                const SizedBox(height: 8),
                Text(
                  item.time,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(color: colors.onSurfaceVariant, fontSize: 9),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildEmptyState() {
    final colors = Theme.of(context).colorScheme;

    return Padding(
      padding: const EdgeInsets.only(top: 88),
      child: Column(
        children: [
          Container(
            width: 116,
            height: 116,
            decoration: BoxDecoration(
              color: colors.surfaceContainerHighest,
              shape: BoxShape.circle,
            ),
            child: Icon(
              Icons.notifications_none_rounded,
              color: colors.primary,
              size: 52,
            ),
          ),
          const SizedBox(height: 14),
          Text(
            AppPreferences.instance.text("Looks like there's nothing here"),
            style: TextStyle(color: colors.onSurfaceVariant, fontSize: 13),
          ),
        ],
      ),
    );
  }
}

class _NotificationDetailsSheet extends StatelessWidget {
  const _NotificationDetailsSheet({required this.item});

  final _NotificationItem item;

  @override
  Widget build(BuildContext context) => Container(
    decoration: BoxDecoration(
      color: Theme.of(context).colorScheme.surface,
      borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
    ),
    child: Padding(
      padding: EdgeInsets.fromLTRB(
        24,
        14,
        24,
        24 + MediaQuery.of(context).viewInsets.bottom,
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Center(
            child: Container(
              width: 38,
              height: 4,
              decoration: BoxDecoration(
                color: const Color(0xFFDCE3EC),
                borderRadius: BorderRadius.circular(4),
              ),
            ),
          ),
          const SizedBox(height: 24),
          Row(
            children: [
              Container(
                width: 52,
                height: 52,
                decoration: BoxDecoration(
                  color: item.color.withValues(alpha: .13),
                  shape: BoxShape.circle,
                ),
                child: Icon(item.icon, color: item.color, size: 25),
              ),
              const Spacer(),
              IconButton(
                onPressed: () => Navigator.of(context).pop(),
                tooltip: 'Close',
                icon: const Icon(
                  Icons.close_rounded,
                  color: Color(0xFF7B8798),
                  size: 21,
                ),
              ),
            ],
          ),
          const SizedBox(height: 20),
          Text(
            AppPreferences.instance.text(item.title),
            style: TextStyle(
              color: Theme.of(context).colorScheme.onSurface,
              fontSize: 21,
              fontWeight: FontWeight.w700,
              height: 1.2,
            ),
          ),
          const SizedBox(height: 8),
          Text(
            '${item.group}  ·  ${item.time}',
            style: TextStyle(
              color: Theme.of(context).colorScheme.onSurfaceVariant,
              fontSize: 12,
            ),
          ),
          const SizedBox(height: 20),
          Divider(
            height: 1,
            color: Theme.of(context).colorScheme.outlineVariant,
          ),
          const SizedBox(height: 18),
          Text(
            AppPreferences.instance.text(item.details),
            style: TextStyle(
              color: Theme.of(context).colorScheme.onSurfaceVariant,
              fontSize: 15,
              height: 1.55,
            ),
          ),
          const SizedBox(height: 26),
          SizedBox(
            width: double.infinity,
            height: 48,
            child: FilledButton(
              onPressed: () => Navigator.of(context).pop(),
              style: FilledButton.styleFrom(
                backgroundColor: brandBlue,
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(13),
                ),
              ),
              child: Text(AppPreferences.instance.text('Close')),
            ),
          ),
        ],
      ),
    ),
  );
}

class _FilterChip extends StatelessWidget {
  const _FilterChip({
    required this.label,
    required this.count,
    required this.selected,
    required this.onTap,
  });

  final String label;
  final int count;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) => Material(
    color: Colors.transparent,
    child: InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(18),
      child: Container(
        padding: const EdgeInsets.fromLTRB(11, 6, 8, 6),
        decoration: BoxDecoration(
          color: selected
              ? Theme.of(context).colorScheme.secondaryContainer
              : Theme.of(context).colorScheme.surfaceContainerHighest,
          borderRadius: BorderRadius.circular(18),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Text(
              label,
              style: TextStyle(
                color: Theme.of(context).colorScheme.onSurfaceVariant,
                fontSize: 12,
              ),
            ),
            const SizedBox(width: 5),
            Container(
              constraints: const BoxConstraints(minWidth: 22, minHeight: 22),
              alignment: Alignment.center,
              padding: const EdgeInsets.symmetric(horizontal: 4),
              decoration: BoxDecoration(
                color: brandBlue,
                borderRadius: BorderRadius.circular(10),
              ),
              child: Text(
                '$count',
                style: const TextStyle(
                  color: Colors.white,
                  fontSize: 10,
                  fontWeight: FontWeight.w600,
                ),
              ),
            ),
          ],
        ),
      ),
    ),
  );
}

class _NotificationItem {
  _NotificationItem({
    required this.group,
    required this.title,
    required this.message,
    required this.details,
    required this.time,
    required this.icon,
    required this.color,
    required this.unread,
  });

  final String group;
  final String title;
  final String message;
  final String details;
  final String time;
  final IconData icon;
  final Color color;
  bool unread;
}
