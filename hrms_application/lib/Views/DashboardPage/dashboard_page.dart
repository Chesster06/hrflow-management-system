import 'dart:async';
import 'dart:math' as math;

import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../Models/employee.dart';
import '../../Shared/app_preferences.dart';
import '../../Shared/app_colors.dart';
import '../../Shared/press_scale.dart';
import 'dashboard_navigation.dart';
import 'notification_page.dart';
import 'profile_home_page.dart';
import 'settings_page.dart';
import 'attendance_page.dart';
import 'personal_information_page.dart';

class DashboardPage extends StatefulWidget {
  const DashboardPage({
    super.key,
    required this.employee,
    required this.onShowToast,
    required this.onLogout,
  });

  final Employee employee;
  final ValueChanged<String> onShowToast;
  final VoidCallback onLogout;

  @override
  State<DashboardPage> createState() => _DashboardPageState();
}

class _DashboardPageState extends State<DashboardPage> {
  static final Uri _hrFlowWebsite = Uri.parse('https://hrflow.my/');

  bool _isClockedIn = false;
  final List<AttendanceRecord> _attendanceRecords = [];
  final List<String> _pageHistory = [];
  String _selectedTab = 'Home';
  bool _isPageLoading = true;
  late DateTime _now;
  Timer? _minuteTimer;
  Timer? _initialPageLoadTimer;

  @override
  void initState() {
    super.initState();
    _refreshTime();
    _initialPageLoadTimer = Timer(
      const Duration(milliseconds: 750),
      _finishPageLoad,
    );
  }

  void _openPage(String page) {
    if (page == _selectedTab) return;
    _pageHistory.add(_selectedTab);
    _showPage(page);
  }

  void _goBack() {
    final previousPage = _pageHistory.isEmpty
        ? 'Home'
        : _pageHistory.removeLast();
    if (previousPage == _selectedTab && !_isPageLoading) return;
    _showPage(previousPage);
  }

  void _showPage(String page) {
    _initialPageLoadTimer?.cancel();
    setState(() {
      _selectedTab = page;
      _isPageLoading = false;
    });
  }

  void _selectBottomPage(DashboardTab tab) {
    if (tab == DashboardTab.website) {
      _openWebsite();
      return;
    }
    final page = tab.label;
    if (page == _selectedTab) return;
    _pageHistory.clear();
    _showPage(page);
  }

  Future<void> _openWebsite() async {
    try {
      final opened = await launchUrl(
        _hrFlowWebsite,
        mode: kIsWeb
            ? LaunchMode.platformDefault
            : LaunchMode.externalApplication,
      );
      if (opened || !mounted) return;
    } catch (_) {
      if (!mounted) return;
    }

    widget.onShowToast('Unable to open the HRFlow website.');
  }

  void _finishPageLoad() {
    if (!mounted) return;
    setState(() => _isPageLoading = false);
  }

  void _refreshTime() {
    _now = DateTime.now();
    final elapsed = Duration(
      seconds: _now.second,
      milliseconds: _now.millisecond,
    );
    _minuteTimer = Timer(const Duration(minutes: 1) - elapsed, () {
      if (!mounted) return;
      if (_selectedTab == 'Home') {
        setState(_refreshTime);
      } else {
        _refreshTime();
      }
    });
  }

  void _toggleAttendance() {
    final clockingIn = !_isClockedIn;
    final timestamp = DateTime.now();

    setState(() {
      _isClockedIn = clockingIn;
      _now = timestamp;
      _attendanceRecords.insert(
        0,
        AttendanceRecord(
          timestamp: timestamp,
          status: clockingIn ? 'Present' : 'Completed',
          event: clockingIn ? 'CLOCK IN' : 'CLOCK OUT',
        ),
      );
    });
  }

  @override
  void dispose() {
    _minuteTimer?.cancel();
    _initialPageLoadTimer?.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final profileBackground = Theme.of(context).brightness == Brightness.dark
        ? const Color(0xFF111827)
        : const Color(0xFFF6F7F9);

    return Scaffold(
      backgroundColor:
          _selectedTab == 'Profile' || _selectedTab == 'Personal information'
          ? profileBackground
          : Theme.of(context).scaffoldBackgroundColor,
      body: Stack(
        fit: StackFit.expand,
        children: [
          SafeArea(
            // Keep the dashboard content clear of the status bar.
            bottom: false,
            child: Column(
              children: [
                if (_selectedTab != 'Home' && _selectedTab != 'Notifications')
                  _buildBackToDashboardButton(),
                Expanded(
                  child: AnimatedSwitcher(
                    duration: const Duration(milliseconds: 240),
                    switchInCurve: Curves.easeOutCubic,
                    switchOutCurve: Curves.easeInCubic,
                    transitionBuilder: (child, animation) =>
                        FadeTransition(opacity: animation, child: child),
                    child: KeyedSubtree(
                      key: ValueKey('$_selectedTab-$_isPageLoading'),
                      child: _isPageLoading
                          ? _SkeletonLoadingPage(page: _selectedTab)
                          : _buildSelectedPage(),
                    ),
                  ),
                ),
              ],
            ),
          ),
          Positioned(
            left: 0,
            right: 0,
            bottom: 0,
            child: DashboardNavigation(
              selected: switch (_selectedTab) {
                'Notifications' => DashboardTab.notifications,
                'Profile' ||
                'Personal information' ||
                'Settings' => DashboardTab.profile,
                _ => DashboardTab.home,
              },
              onSelected: _selectBottomPage,
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildSelectedPage() => switch (_selectedTab) {
    'Settings' => const SettingsPage(),
    'Notifications' => NotificationPage(onBack: _goBack),
    'Attendance' => AttendancePage(records: _attendanceRecords),
    'Personal information' => PersonalInformationPage(
      employee: widget.employee,
    ),
    'Profile' => ProfileHomePage(
      employee: widget.employee,
      onOpenPersonalInformation: () => _openPage('Personal information'),
      onOpenSettings: () => _openPage('Settings'),
      onLogout: widget.onLogout,
    ),
    _ => _buildHomePage(),
  };

  Widget _buildBackToDashboardButton() {
    final colors = Theme.of(context).colorScheme;

    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 12, 16, 8),
      child: Align(
        alignment: Alignment.centerLeft,
        child: IconButton(
          tooltip: AppPreferences.instance.text('Back'),
          onPressed: _goBack,
          icon: const Icon(Icons.arrow_back_rounded, size: 20),
          style: IconButton.styleFrom(
            backgroundColor: colors.surface,
            foregroundColor: colors.onSurface,
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(14),
              side: BorderSide(color: colors.outlineVariant),
            ),
            fixedSize: const Size(44, 44),
            padding: EdgeInsets.zero,
          ),
        ),
      ),
    );
  }

  Widget _buildHomePage() => ListView(
    physics: const AlwaysScrollableScrollPhysics(),
    padding: const EdgeInsets.fromLTRB(22, 24, 22, 150),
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
          _buildQuickAction('attendance.png', 'Attendance'),
          _buildQuickAction('leave.png', 'Leave'),
          _buildQuickAction('claims.png', 'Claims'),
          _buildQuickAction('payslip.png', 'Payslip'),
        ],
      ),
    ],
  );

  Widget _buildWelcomeCard(DateTime date) {
    final preferences = AppPreferences.instance;
    final colors = Theme.of(context).colorScheme;
    final isDark = Theme.of(context).brightness == Brightness.dark;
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
        '${preferences.text(weekdays[date.weekday - 1])}, ${date.day} ${preferences.text(months[date.month - 1])} ${date.year}';

    return Container(
      height: 158,
      clipBehavior: Clip.antiAlias,
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(17),
        gradient: LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: isDark
              ? const [Color(0xFF1F2D41), Color(0xFF172235)]
              : const [Color(0xFFEAF5FF), Color(0xFFD8EBFF)],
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
          if (isDark) const ColoredBox(color: Color(0xCC111827)),
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 12, 16, 12),
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Icon(Icons.calendar_month, size: 14, color: colors.primary),
                    const SizedBox(width: 7),
                    Expanded(
                      child: Text(
                        dateLabel,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: TextStyle(
                          color: isDark
                              ? colors.onSurfaceVariant
                              : const Color(0xFF365D91),
                          fontSize: 11,
                          fontWeight: FontWeight.w500,
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 12),
                Text(
                  '${preferences.text('Welcome, ')}${widget.employee.name}',
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(
                    color: isDark ? colors.onSurface : brandNavy,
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
    final colors = Theme.of(context).colorScheme;
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final time = TimeOfDay.fromDateTime(_now);
    final hour = time.hourOfPeriod == 0 ? 12 : time.hourOfPeriod;
    final minutes = time.minute.toString().padLeft(2, '0');
    final active = _isClockedIn;

    return Container(
      padding: const EdgeInsets.all(18),
      decoration: BoxDecoration(
        gradient: LinearGradient(
          begin: Alignment.topRight,
          end: Alignment.bottomLeft,
          colors: isDark
              ? const [Color(0xFF25354A), Color(0xFF1E2B3C), Color(0xFF192536)]
              : const [Color(0xFFEAF4FF), Colors.white, Colors.white],
          stops: [0, .58, 1],
        ),
        borderRadius: BorderRadius.circular(22),
        border: Border.all(color: colors.outlineVariant),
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
                          style: TextStyle(
                            fontSize: 17,
                            letterSpacing: 0,
                            color: colors.onSurfaceVariant,
                          ),
                        ),
                      ],
                    ),
                    style: TextStyle(
                      color: colors.onSurface,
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
                    painter: _ClockFace(time, isDark: isDark),
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 18),
          PressScale(
            child: FilledButton.icon(
              onPressed: _toggleAttendance,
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
              label: Text(
                AppPreferences.instance.text(active ? 'CLOCK OUT' : 'CLOCK IN'),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildQuickAction(
    String illustrationAsset,
    String actionLabel,
  ) => InkWell(
    onTap: actionLabel == 'Attendance'
        ? () => _openPage('Attendance')
        : () => widget.onShowToast(
            '$actionLabel is available in the HRFlow web workspace.',
          ),
    borderRadius: BorderRadius.circular(14),
    child: Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 12),
      decoration: BoxDecoration(
        color: Theme.of(context).colorScheme.surface,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: Theme.of(context).colorScheme.outlineVariant),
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
              width: 76,
              height: 76,
              fit: BoxFit.contain,
              cacheWidth: (76 * MediaQuery.devicePixelRatioOf(context)).round(),
              cacheHeight: (76 * MediaQuery.devicePixelRatioOf(context))
                  .round(),
              filterQuality: FilterQuality.medium,
              excludeFromSemantics: true,
            ),
          ),
          const SizedBox(height: 8),
          Text(
            AppPreferences.instance.text(actionLabel),
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: TextStyle(
              color: Theme.of(context).colorScheme.onSurface,
              fontWeight: FontWeight.w600,
              fontSize: 13,
            ),
          ),
        ],
      ),
    ),
  );
}

class _SkeletonLoadingPage extends StatelessWidget {
  const _SkeletonLoadingPage({required this.page});

  final String page;

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;

    return TweenAnimationBuilder<double>(
      tween: Tween(begin: 0, end: 1),
      duration: const Duration(milliseconds: 180),
      builder: (context, opacity, child) =>
          Opacity(opacity: opacity, child: child),
      child: _SkeletonShimmer(child: _buildPageSkeleton(isDark)),
    );
  }

  Widget _buildPageSkeleton(bool isDark) => switch (page) {
    'Notifications' => _notificationSkeleton(isDark),
    'Attendance' => _attendanceSkeleton(isDark),
    'Personal information' => _profileSkeleton(),
    'Profile' || 'Settings' => _profileSkeleton(),
    _ => _homeSkeleton(isDark),
  };

  Widget _homeSkeleton(bool isDark) => ListView(
    padding: const EdgeInsets.fromLTRB(22, 24, 22, 150),
    children: [
      const _SkeletonBlock(height: 158, radius: 17),
      const SizedBox(height: 16),
      _cardSkeleton(height: 164, isDark: isDark),
      const SizedBox(height: 14),
      GridView.count(
        shrinkWrap: true,
        physics: const NeverScrollableScrollPhysics(),
        crossAxisCount: 2,
        mainAxisSpacing: 10,
        crossAxisSpacing: 10,
        childAspectRatio: 1.25,
        children: List.generate(
          4,
          (_) => _cardSkeleton(height: 110, isDark: isDark),
        ),
      ),
    ],
  );

  Widget _notificationSkeleton(bool isDark) => ListView(
    padding: const EdgeInsets.fromLTRB(18, 10, 18, 150),
    children: [
      const SizedBox(
        height: 46,
        child: Center(child: _SkeletonBlock(width: 130, height: 18)),
      ),
      const SizedBox(height: 14),
      const _SkeletonBlock(height: 46, radius: 30),
      const SizedBox(height: 12),
      const Row(
        children: [
          _SkeletonBlock(width: 66, height: 28, radius: 18),
          SizedBox(width: 8),
          _SkeletonBlock(width: 88, height: 28, radius: 18),
        ],
      ),
      const SizedBox(height: 20),
      const _SkeletonBlock(width: 55, height: 14),
      const SizedBox(height: 8),
      _notificationRowSkeleton(isDark),
      _notificationRowSkeleton(isDark),
      const SizedBox(height: 12),
      const _SkeletonBlock(width: 72, height: 14),
      const SizedBox(height: 8),
      _notificationRowSkeleton(isDark),
      _notificationRowSkeleton(isDark),
      _notificationRowSkeleton(isDark),
    ],
  );

  Widget _attendanceSkeleton(bool isDark) => ListView(
    padding: const EdgeInsets.fromLTRB(22, 28, 22, 150),
    children: [
      const _SkeletonBlock(width: 160, height: 31),
      const SizedBox(height: 8),
      const _SkeletonBlock(width: 190, height: 15),
      const SizedBox(height: 22),
      _cardSkeleton(height: 185, isDark: isDark),
    ],
  );

  Widget _profileSkeleton() => ListView(
    padding: const EdgeInsets.fromLTRB(20, 38, 20, 150),
    children: [
      const Center(child: _SkeletonBlock(width: 80, height: 80, radius: 50)),
      const SizedBox(height: 12),
      const Center(child: _SkeletonBlock(width: 125, height: 19)),
      const SizedBox(height: 7),
      const Center(child: _SkeletonBlock(width: 180, height: 13)),
      const SizedBox(height: 24),
      for (var i = 0; i < 5; i++) ...[
        const _SkeletonBlock(height: 54, radius: 15),
        const SizedBox(height: 10),
      ],
    ],
  );

  Widget _cardSkeleton({required double height, required bool isDark}) =>
      Container(
        height: height,
        padding: const EdgeInsets.all(17),
        decoration: BoxDecoration(
          color: isDark ? const Color(0xFF202B3A) : const Color(0xFFE9EEF4),
          borderRadius: BorderRadius.circular(18),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const _SkeletonBlock(width: 110, height: 13),
            const SizedBox(height: 11),
            const _SkeletonBlock(width: 175, height: 27),
            const Spacer(),
            _SkeletonBlock(height: height > 130 ? 40 : 12, radius: 12),
          ],
        ),
      );

  Widget _notificationRowSkeleton(bool isDark) => Container(
    height: 74,
    margin: const EdgeInsets.only(bottom: 9),
    padding: const EdgeInsets.all(12),
    decoration: BoxDecoration(
      color: isDark ? const Color(0xFF202B3A) : const Color(0xFFE9EEF4),
      borderRadius: BorderRadius.circular(15),
    ),
    child: const Row(
      children: [
        _SkeletonBlock(width: 42, height: 42, radius: 30),
        SizedBox(width: 12),
        Expanded(
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              _SkeletonBlock(width: 145, height: 13),
              SizedBox(height: 8),
              _SkeletonBlock(width: 190, height: 10),
            ],
          ),
        ),
      ],
    ),
  );
}

class _SkeletonShimmer extends StatefulWidget {
  const _SkeletonShimmer({required this.child});

  final Widget child;

  @override
  State<_SkeletonShimmer> createState() => _SkeletonShimmerState();
}

class _SkeletonShimmerState extends State<_SkeletonShimmer>
    with SingleTickerProviderStateMixin {
  late final AnimationController _controller;

  @override
  void initState() {
    super.initState();
    _controller = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1250),
    )..repeat();
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => AnimatedBuilder(
    animation: _controller,
    child: widget.child,
    builder: (context, child) {
      final start = -1.7 + _controller.value * 3.4;
      final isDark = Theme.of(context).brightness == Brightness.dark;
      return ShaderMask(
        blendMode: BlendMode.srcATop,
        shaderCallback: (bounds) => LinearGradient(
          begin: Alignment(start, 0),
          end: Alignment(start + 1.15, 0),
          colors: isDark
              ? const [Color(0xFF1A2432), Color(0xFF2B3A4E), Color(0xFF1A2432)]
              : const [Color(0xFFE8EDF3), Color(0xFFFAFCFF), Color(0xFFE8EDF3)],
          stops: const [0.25, 0.5, 0.75],
        ).createShader(Offset.zero & bounds.size),
        child: child,
      );
    },
  );
}

class _SkeletonBlock extends StatelessWidget {
  const _SkeletonBlock({this.width, required this.height, this.radius = 8});

  final double? width;
  final double height;
  final double radius;

  @override
  Widget build(BuildContext context) => Container(
    width: width,
    height: height,
    decoration: BoxDecoration(
      color: Theme.of(context).brightness == Brightness.dark
          ? const Color(0xFF202B3A)
          : const Color(0xFFE8EDF3),
      borderRadius: BorderRadius.circular(radius),
    ),
  );
}

class _ClockFace extends CustomPainter {
  const _ClockFace(this.time, {required this.isDark});

  final TimeOfDay time;
  final bool isDark;

  @override
  void paint(Canvas canvas, Size size) {
    canvas.translate(size.width / 2, size.height / 2);
    final scale = size.shortestSide / 82;
    canvas.scale(scale);
    final paint = Paint()..strokeCap = StrokeCap.round;
    canvas.drawCircle(
      Offset.zero,
      41,
      paint..color = isDark ? const Color(0xFF344B69) : const Color(0xFFD8E9FF),
    );
    canvas.drawCircle(
      Offset.zero,
      35,
      paint..color = isDark ? const Color(0xFF172235) : Colors.white,
    );
    for (var i = 0; i < 12; i++) {
      final major = i % 3 == 0;
      paint
        ..color = major
            ? brandBlue
            : isDark
            ? const Color(0xFF7188A8)
            : const Color(0xFFAAC9F1)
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

    hand(
      (time.hourOfPeriod + time.minute / 60) / 12,
      15,
      4,
      isDark ? const Color(0xFFE7EDF5) : brandNavy,
    );
    hand(time.minute / 60, 22, 3, brandBlue);
    canvas.drawCircle(Offset.zero, 4, paint..color = brandMint);
  }

  @override
  bool shouldRepaint(_ClockFace oldDelegate) =>
      oldDelegate.time != time || oldDelegate.isDark != isDark;
}
