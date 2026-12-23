import 'dart:async';
import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../../Models/employee.dart';
import '../../Shared/app_colors.dart';

class DashboardPage extends StatefulWidget {
  const DashboardPage({
    super.key,
    required this.employee,
    required this.onShowToast,
  });

  final Employee employee;
  final ValueChanged<String> onShowToast;

  @override
  State<DashboardPage> createState() => _DashboardPageState();
}

class _DashboardPageState extends State<DashboardPage> {
  bool _isClockedIn = false;
  String _selectedTab = 'Home';
  late DateTime _now;
  Timer? _minuteTimer;

  @override
  void initState() {
    super.initState();
    _refreshTime();
  }

  void _refreshTime() {
    _now = DateTime.now();
    final elapsed = Duration(
      seconds: _now.second,
      milliseconds: _now.millisecond,
    );
    _minuteTimer = Timer(
      const Duration(minutes: 1) - elapsed,
      () => setState(_refreshTime),
    );
  }

  @override
  void dispose() {
    _minuteTimer?.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: SafeArea(
        // Keep the dashboard content clear of the status bar. The bottom
        // navigation handles its own system gesture/home-indicator inset.
        bottom: false,
        child: Column(
          children: [
            Expanded(
              child: ListView(
                physics: const AlwaysScrollableScrollPhysics(),
                padding: const EdgeInsets.fromLTRB(22, 24, 22, 48),
                children: [
                  _buildWelcomeCard(_now),
                  const SizedBox(height: 16),
                  _buildAttendanceCard(),
                  const SizedBox(height: 14),
                  GridView.count(
                    shrinkWrap: true,
                    physics: const NeverScrollableScrollPhysics(),
                    crossAxisCount: 2,
                    mainAxisSpacing: 10,
                    crossAxisSpacing: 10,
                    childAspectRatio: 1.25,
                    children: [
                      _buildQuickAction('claims.png', 'Claims'),
                      _buildQuickAction('leave.png', 'Leave'),
                      _buildQuickAction('attendance.png', 'Attendance'),
                      _buildQuickAction('payslip.png', 'Payslip'),
                    ],
                  ),
                ],
              ),
            ),
            _buildBottomNavigation(),
          ],
        ),
      ),
    );
  }

  Widget _buildWelcomeCard(DateTime date) {
    const weekdays = [
      'Monday',
      'Tuesday',
      'Wednesday',
      'Thursday',
      'Friday',
      'Saturday',
      'Sunday',
    ];
    const months = [
      'January',
      'February',
      'March',
      'April',
      'May',
      'June',
      'July',
      'August',
      'September',
      'October',
      'November',
      'December',
    ];
    final dateLabel =
        '${weekdays[date.weekday - 1]}, ${date.day} ${months[date.month - 1]} ${date.year}';

    return Container(
      height: 158,
      clipBehavior: Clip.antiAlias,
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(17),
        gradient: const LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [Color(0xFFEAF5FF), Color(0xFFD8EBFF)],
        ),
      ),
      child: Stack(
        fit: StackFit.expand,
        children: [
          Image.asset(
            'assets/dashboard-skyline.png',
            fit: BoxFit.fitWidth,
            alignment: Alignment.bottomRight,
            filterQuality: FilterQuality.medium,
          ),
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 12, 28, 12),
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    const Icon(
                      Icons.calendar_month,
                      size: 14,
                      color: brandBlue,
                    ),
                    const SizedBox(width: 7),
                    Expanded(
                      child: Text(
                        dateLabel,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(
                          color: Color(0xFF365D91),
                          fontSize: 11,
                          fontWeight: FontWeight.w500,
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 12),
                Text(
                  'Welcome, ${widget.employee.name}',
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(
                    color: brandNavy,
                    fontSize: 22,
                    fontWeight: FontWeight.w800,
                    height: 1.12,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildAttendanceCard() {
    final time = TimeOfDay.fromDateTime(_now);
    final hour = time.hourOfPeriod == 0 ? 12 : time.hourOfPeriod;
    final minutes = time.minute.toString().padLeft(2, '0');
    final active = _isClockedIn;

    return Container(
      padding: const EdgeInsets.all(18),
      decoration: BoxDecoration(
        gradient: const LinearGradient(
          begin: Alignment.topRight,
          end: Alignment.bottomLeft,
          colors: [Color(0xFFEAF4FF), Colors.white, Colors.white],
          stops: [0, .58, 1],
        ),
        borderRadius: BorderRadius.circular(22),
        border: Border.all(color: const Color(0xFFE0EAF6)),
        boxShadow: [
          BoxShadow(
            color: brandNavy.withValues(alpha: .07),
            blurRadius: 18,
            offset: const Offset(0, 6),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              Expanded(
                flex: 2,
                child: FittedBox(
                  alignment: Alignment.centerLeft,
                  fit: BoxFit.scaleDown,
                  child: Text.rich(
                    TextSpan(
                      text: '$hour:$minutes',
                      children: [
                        TextSpan(
                          text: time.period == DayPeriod.am ? ' AM' : ' PM',
                          style: const TextStyle(
                            fontSize: 17,
                            letterSpacing: 0,
                            color: Color(0xFF526784),
                          ),
                        ),
                      ],
                    ),
                    style: const TextStyle(
                      color: brandNavy,
                      fontSize: 44,
                      height: 1.1,
                      letterSpacing: -1.8,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ),
              ),
              Flexible(
                child: Align(
                  alignment: Alignment.centerRight,
                  child: CustomPaint(
                    size: const Size.square(82),
                    painter: _ClockFace(time),
                  ),
                ),
              ),
            ],
          ),
          const Divider(height: 28, color: Color(0xFFE4ECF6)),
          const Wrap(
            alignment: WrapAlignment.spaceBetween,
            spacing: 12,
            runSpacing: 8,
            children: [
              _ScheduleDetail(Icons.schedule_rounded, '9:00 AM – 6:00 PM'),
              _ScheduleDetail(Icons.coffee_outlined, '60 min break'),
            ],
          ),
          const SizedBox(height: 16),
          FilledButton.icon(
            onPressed: () => setState(() => _isClockedIn = !active),
            style: FilledButton.styleFrom(
              minimumSize: const Size(0, 50),
              backgroundColor: active
                  ? const Color(0xFFC53547)
                  : const Color(0xFF008573),
              foregroundColor: Colors.white,
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(14),
              ),
              textStyle: const TextStyle(
                fontSize: 16,
                fontWeight: FontWeight.w600,
              ),
            ),
            icon: Icon(
              active ? Icons.logout_rounded : Icons.login_rounded,
              size: 20,
            ),
            label: Text(active ? 'Clock out' : 'Clock in'),
          ),
        ],
      ),
    );
  }

  Widget _buildQuickAction(String illustrationAsset, String actionLabel) =>
      InkWell(
        onTap: () => widget.onShowToast(
          '$actionLabel is available in the HRFlow web workspace.',
        ),
        borderRadius: BorderRadius.circular(14),
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 14),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(14),
            border: Border.all(color: const Color(0xFFE9EEF5)),
            boxShadow: [
              BoxShadow(
                color: brandNavy.withValues(alpha: .055),
                blurRadius: 10,
                offset: const Offset(0, 3),
              ),
            ],
          ),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Flexible(
                child: Image.asset(
                  'assets/quick_actions/$illustrationAsset',
                  width: 68,
                  height: 52,
                  fit: BoxFit.contain,
                ),
              ),
              const SizedBox(height: 8),
              Text(
                actionLabel,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: const TextStyle(
                  color: brandNavy,
                  fontWeight: FontWeight.w600,
                  fontSize: 12,
                ),
              ),
            ],
          ),
        ),
      );

  Widget _buildBottomNavigation() => SafeArea(
    top: false,
    minimum: const EdgeInsets.fromLTRB(14, 10, 14, 20),
    child: ConstrainedBox(
      constraints: const BoxConstraints(maxWidth: 480),
      child: DecoratedBox(
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(36),
          boxShadow: const [
            BoxShadow(
              color: Color(0x1F153E79),
              blurRadius: 22,
              offset: Offset(0, 6),
            ),
            BoxShadow(color: Color(0x0C153E79), blurRadius: 5),
          ],
        ),
        child: Material(
          color: Colors.white,
          shape: const StadiumBorder(
            side: BorderSide(color: Color(0xFFE5EDF8)),
          ),
          child: Padding(
            padding: const EdgeInsets.all(8),
            child: Row(
              children: [
                _buildNavigationItem(Icons.home_outlined, 'Home'),
                _buildNavigationItem(Icons.settings_outlined, 'Settings'),
                SizedBox.square(
                  dimension: 48,
                  child: IconButton.filled(
                    tooltip: 'More',
                    style: IconButton.styleFrom(
                      backgroundColor: brandBlue,
                      foregroundColor: Colors.white,
                      elevation: 3,
                      shadowColor: const Color(0x660962D8),
                    ),
                    onPressed: () => setState(() => _selectedTab = 'More'),
                    icon: const Icon(Icons.grid_view_rounded, size: 22),
                  ),
                ),
                _buildNavigationItem(Icons.notifications_none_rounded, 'Inbox'),
                _buildNavigationItem(Icons.person_outline_rounded, 'Profile'),
              ],
            ),
          ),
        ),
      ),
    ),
  );

  Widget _buildNavigationItem(IconData icon, String label) {
    final selected = _selectedTab == label;
    void selectTab() => setState(() => _selectedTab = label);
    return Expanded(
      child: Semantics(
        selected: selected,
        button: true,
        label: label,
        excludeSemantics: true,
        onTap: selectTab,
        child: InkWell(
          customBorder: const StadiumBorder(),
          onTap: selectTab,
          child: AnimatedContainer(
            height: 48,
            duration: const Duration(milliseconds: 200),
            curve: Curves.easeOut,
            decoration: ShapeDecoration(
              color: selected ? const Color(0xFFE5F0FF) : Colors.transparent,
              shape: const StadiumBorder(),
            ),
            child: Icon(
              icon,
              size: 23,
              color: selected ? brandBlue : const Color(0xFF415674),
            ),
          ),
        ),
      ),
    );
  }
}

class _ScheduleDetail extends StatelessWidget {
  const _ScheduleDetail(this.icon, this.label);

  final IconData icon;
  final String label;

  @override
  Widget build(BuildContext context) => Row(
    mainAxisSize: MainAxisSize.min,
    children: [
      Icon(icon, size: 17, color: brandBlue),
      const SizedBox(width: 6),
      Flexible(
        child: Text(
          label,
          style: const TextStyle(
            color: Color(0xFF465B77),
            fontSize: 12,
            fontWeight: FontWeight.w500,
          ),
        ),
      ),
    ],
  );
}

class _ClockFace extends CustomPainter {
  const _ClockFace(this.time);
  final TimeOfDay time;

  @override
  void paint(Canvas canvas, Size size) {
    canvas.translate(size.width / 2, size.height / 2);
    final scale = size.shortestSide / 82;
    canvas.scale(scale);
    final paint = Paint()..strokeCap = StrokeCap.round;
    canvas.drawCircle(Offset.zero, 41, paint..color = const Color(0xFFD8E9FF));
    canvas.drawCircle(Offset.zero, 35, paint..color = Colors.white);
    for (var i = 0; i < 12; i++) {
      final major = i % 3 == 0;
      paint
        ..color = major ? brandBlue : const Color(0xFFAAC9F1)
        ..strokeWidth = major ? 2.6 : 2;
      canvas.drawLine(
        const Offset(0, -29),
        Offset(0, major ? -25 : -27),
        paint,
      );
      canvas.rotate(math.pi / 6);
    }
    void hand(double turns, double length, double width, Color color) {
      canvas.save();
      canvas.rotate(turns * 2 * math.pi);
      canvas.drawLine(
        Offset.zero,
        Offset(0, -length),
        paint
          ..color = color
          ..strokeWidth = width,
      );
      canvas.restore();
    }

    hand((time.hourOfPeriod + time.minute / 60) / 12, 15, 4, brandNavy);
    hand(time.minute / 60, 22, 3, brandBlue);
    canvas.drawCircle(Offset.zero, 4, paint..color = brandMint);
  }

  @override
  bool shouldRepaint(_ClockFace oldDelegate) => oldDelegate.time != time;
}
