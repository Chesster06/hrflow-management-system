import 'package:flutter/foundation.dart';

import '../Models/attendance_summary.dart';
import '../Services/hrflow_api.dart';

class DashboardViewModel extends ChangeNotifier {
  DashboardViewModel(this._hrflowApi);

  final HrflowApi _hrflowApi;

  AttendanceSummary? _attendanceSummary;
  bool _isAttendanceLoading = false;
  bool _isClockActionInProgress = false;
  String? _errorMessage;

  AttendanceSummary? get attendanceSummary => _attendanceSummary;
  bool get isAttendanceLoading => _isAttendanceLoading;
  bool get isClockActionInProgress => _isClockActionInProgress;

  String? takeErrorMessage() {
    final errorMessage = _errorMessage;
    _errorMessage = null;
    return errorMessage;
  }

  Future<void> loadAttendance() async {
    if (_isAttendanceLoading) return;
    _isAttendanceLoading = true;
    _errorMessage = null;
    notifyListeners();

    try {
      _attendanceSummary = await _hrflowApi.getAttendance();
    } catch (exception) {
      _errorMessage = exception.toString().replaceFirst('Exception: ', '');
    } finally {
      _isAttendanceLoading = false;
      notifyListeners();
    }
  }

  Future<void> toggleClock() async {
    if (_isClockActionInProgress ||
        _isAttendanceLoading ||
        _attendanceSummary == null) {
      return;
    }

    _isClockActionInProgress = true;
    _errorMessage = null;
    notifyListeners();

    try {
      final clockEventType = _attendanceSummary!.isClockedIn ? 'out' : 'in';
      await _hrflowApi.submitClockEvent(clockEventType);
      _attendanceSummary = await _hrflowApi.getAttendance();
    } catch (exception) {
      _errorMessage = exception.toString().replaceFirst('Exception: ', '');
    } finally {
      _isClockActionInProgress = false;
      notifyListeners();
    }
  }
}
