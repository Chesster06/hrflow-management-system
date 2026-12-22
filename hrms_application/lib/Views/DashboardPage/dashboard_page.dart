import 'dart:async';

import 'package:flutter/material.dart';

import '../../Models/employee.dart';
import '../../Shared/app_colors.dart';
import '../../ViewModels/dashboard_view_model.dart';

class DashboardPage extends StatefulWidget {
  const DashboardPage({
    super.key,
    required this.employee,
    required this.viewModel,
    required this.onShowToast,
  });

  final Employee employee;
  final DashboardViewModel viewModel;
  final ValueChanged<String> onShowToast;

  @override
  State<DashboardPage> createState() => _DashboardPageState();
}

class _DashboardPageState extends State<DashboardPage> {
  @override
  void initState() {
    super.initState();
    unawaited(_loadAttendance());
  }

  Future<void> _loadAttendance() async {
    await widget.viewModel.loadAttendance();
    _showViewModelError();
  }

  Future<void> _toggleClock() async {
    await widget.viewModel.toggleClock();
    _showViewModelError();
  }

  void _showViewModelError() {
    if (!mounted) return;
    final errorMessage = widget.viewModel.takeErrorMessage();
    if (errorMessage != null) widget.onShowToast(errorMessage);
  }

  @override
  Widget build(BuildContext context) => ListenableBuilder(
    listenable: widget.viewModel,
    builder: (context, _) {
      final currentDateTime = DateTime.now();
      final currentTimeLabel =
          '${currentDateTime.hour % 12 == 0 ? 12 : currentDateTime.hour % 12}:${currentDateTime.minute.toString().padLeft(2, '0')}${currentDateTime.hour < 12 ? 'AM' : 'PM'}';
      final attendanceSummary = widget.viewModel.attendanceSummary;

      return Scaffold(
        body: SafeArea(
          child: Column(
            children: [
              Expanded(
                child: RefreshIndicator(
                  onRefresh: _loadAttendance,
                  child: ListView(
                    padding: const EdgeInsets.fromLTRB(22, 24, 22, 24),
                    children: [
                      Row(
                        children: [
                          Expanded(
                            child: Text(
                              'Good morning, \u{1F44B}\n${widget.employee.firstName}.',
                              style: const TextStyle(
                                fontSize: 23,
                                fontWeight: FontWeight.w800,
                                color: brandNavy,
                                height: 1.18,
                              ),
                            ),
                          ),
                          CircleAvatar(
                            radius: 23,
                            backgroundColor: const Color(0xFFEAF3FF),
                            child: Text(
                              widget.employee.firstName
                                  .substring(0, 1)
                                  .toUpperCase(),
                              style: const TextStyle(
                                color: brandBlue,
                                fontWeight: FontWeight.bold,
                              ),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 5),
                      const Text(
                        'Begin another great day by clocking in.',
                        style: TextStyle(
                          color: Color(0xFF64748B),
                          fontSize: 13,
                        ),
                      ),
                      const SizedBox(height: 18),
                      _buildAttendanceCard(
                        currentDateTime: currentDateTime,
                        currentTimeLabel: currentTimeLabel,
                        isClockedIn: attendanceSummary?.isClockedIn ?? false,
                        isAttendanceLoading:
                            widget.viewModel.isAttendanceLoading,
                        isClockActionInProgress:
                            widget.viewModel.isClockActionInProgress,
                      ),
                      const SizedBox(height: 14),
                      GridView.count(
                        shrinkWrap: true,
                        physics: const NeverScrollableScrollPhysics(),
                        crossAxisCount: 2,
                        mainAxisSpacing: 10,
                        crossAxisSpacing: 10,
                        childAspectRatio: 1.55,
                        children: [
                          _buildQuickAction(Icons.receipt_long, 'Claims'),
                          _buildQuickAction(Icons.event_available, 'Leave'),
                          _buildQuickAction(Icons.calendar_month, 'Attendance'),
                          _buildQuickAction(Icons.payments_outlined, 'Payslip'),
                        ],
                      ),
                    ],
                  ),
                ),
              ),
              _buildBottomNavigation(),
            ],
          ),
        ),
      );
    },
  );

  Widget _buildAttendanceCard({
    required DateTime currentDateTime,
    required String currentTimeLabel,
    required bool isClockedIn,
    required bool isAttendanceLoading,
    required bool isClockActionInProgress,
  }) {
    const weekdayLabels = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];
    const monthLabels = [
      'JAN',
      'FEB',
      'MAR',
      'APR',
      'MAY',
      'JUN',
      'JUL',
      'AUG',
      'SEP',
      'OCT',
      'NOV',
      'DEC',
    ];
    final dateLabel =
        '${weekdayLabels[currentDateTime.weekday - 1]}, ${currentDateTime.day} ${monthLabels[currentDateTime.month - 1]}';

    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        boxShadow: [
          BoxShadow(
            color: brandNavy.withValues(alpha: .06),
            blurRadius: 12,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            dateLabel,
            style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w700),
          ),
          const SizedBox(height: 4),
          Text(
            currentTimeLabel,
            style: const TextStyle(
              fontSize: 35,
              fontWeight: FontWeight.w800,
              color: brandNavy,
              height: 1,
            ),
          ),
          Text(
            isClockedIn ? 'On time' : 'Ready to clock in',
            style: const TextStyle(
              fontSize: 11,
              color: brandMint,
              fontWeight: FontWeight.w600,
            ),
          ),
          const SizedBox(height: 15),
          const Text(
            'WORKING HOURS',
            style: TextStyle(
              fontSize: 10,
              fontWeight: FontWeight.w700,
              color: Color(0xFF64748B),
            ),
          ),
          const Text(
            'Starts 9:00 AM \u00B7 Ends 6:00 PM \u00B7 60 min break',
            style: TextStyle(fontSize: 10, color: Color(0xFF64748B)),
          ),
          const SizedBox(height: 12),
          SizedBox(
            width: double.infinity,
            height: 44,
            child: FilledButton(
              onPressed:
                  isClockActionInProgress ||
                      isAttendanceLoading ||
                      widget.viewModel.attendanceSummary == null
                  ? null
                  : _toggleClock,
              style: FilledButton.styleFrom(
                backgroundColor: isClockedIn
                    ? const Color(0xFFE52222)
                    : brandMint,
                foregroundColor: Colors.white,
                elevation: 0,
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(9),
                ),
              ),
              child: Text(
                isAttendanceLoading
                    ? 'Loading attendance'
                    : isClockActionInProgress
                    ? 'Please wait\u2026'
                    : isClockedIn
                    ? 'Clock out'
                    : 'Clock in',
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildQuickAction(IconData actionIcon, String actionLabel) => InkWell(
    onTap: () => widget.onShowToast(
      '$actionLabel is available in the HRFlow web workspace.',
    ),
    borderRadius: BorderRadius.circular(13),
    child: Container(
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(13),
      ),
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Icon(actionIcon, color: brandBlue, size: 26),
          const SizedBox(height: 5),
          Text(
            actionLabel,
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

  Widget _buildBottomNavigation() => Container(
    height: 58,
    padding: const EdgeInsets.symmetric(horizontal: 12),
    decoration: const BoxDecoration(
      color: Colors.white,
      border: Border(top: BorderSide(color: Color(0xFFE4EAF2))),
    ),
    child: Row(
      mainAxisAlignment: MainAxisAlignment.spaceAround,
      children: [
        _buildNavigationItem(Icons.home, 'Home', isSelected: true),
        _buildNavigationItem(Icons.person_outline, 'My info'),
        IconButton.filled(
          onPressed: () =>
              widget.onShowToast('Choose an action from the dashboard.'),
          icon: const Icon(Icons.add),
        ),
        _buildNavigationItem(Icons.notifications_none, 'Inbox'),
        _buildNavigationItem(Icons.grid_view, 'More'),
      ],
    ),
  );

  Widget _buildNavigationItem(
    IconData navigationIcon,
    String navigationLabel, {
    bool isSelected = false,
  }) => InkWell(
    onTap: () {},
    child: Column(
      mainAxisAlignment: MainAxisAlignment.center,
      children: [
        Icon(
          navigationIcon,
          color: isSelected ? brandBlue : const Color(0xFF8794A8),
          size: 20,
        ),
        Text(
          navigationLabel,
          style: TextStyle(
            fontSize: 9,
            color: isSelected ? brandBlue : const Color(0xFF8794A8),
          ),
        ),
      ],
    ),
  );
}
