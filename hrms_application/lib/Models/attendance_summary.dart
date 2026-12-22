class AttendanceSummary {
  const AttendanceSummary({required this.isClockedIn});

  final bool isClockedIn;

  factory AttendanceSummary.fromJson(Map<String, dynamic> attendanceJson) =>
      AttendanceSummary(isClockedIn: attendanceJson['clockedIn'] == true);
}
