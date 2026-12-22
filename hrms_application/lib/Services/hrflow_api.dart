import 'dart:convert';

import 'package:http/http.dart' as http;

import '../Models/attendance_summary.dart';
import '../Models/employee.dart';
import 'api_client.dart';

class HrflowApi {
  HrflowApi({String? serverBaseUrl})
    : baseUrl =
          serverBaseUrl ??
          const String.fromEnvironment(
            'HRFLOW_URL',
            defaultValue: 'https://rss4479m-4000.asse.devtunnels.ms',
          );

  final String baseUrl;
  final http.Client _httpClient = createPlatformApiClient();
  String? _sessionCookie;

  Map<String, String>? get _sessionCookieHeader =>
      _sessionCookie == null ? null : {'Cookie': _sessionCookie!};

  Map<String, String> get _requestHeaders => {
    'Content-Type': 'application/json',
    ...?_sessionCookieHeader,
    'X-HRFlow': '1',
  };

  Future<Employee?> getCurrentSession() async {
    final response = await _httpClient.get(
      Uri.parse('$baseUrl/api/v1/auth/session'),
      headers: _requestHeaders,
    );
    if (response.statusCode != 200) {
      throw Exception('Could not connect to HRFlow.');
    }
    final responseData = jsonDecode(response.body) as Map<String, dynamic>;
    final employeeJson = responseData['employee'] as Map<String, dynamic>?;
    return employeeJson == null ? null : Employee.fromJson(employeeJson);
  }

  Future<Employee> signIn(
    String employeeId,
    String password, {
    bool rememberMe = false,
  }) async {
    final response = await _httpClient.post(
      Uri.parse('$baseUrl/api/v1/auth/login'),
      headers: _requestHeaders,
      body: jsonEncode({
        'employeeId': employeeId,
        'password': password,
        'remember': rememberMe,
      }),
    );
    if (response.statusCode != 200) {
      final responseData = jsonDecode(response.body) as Map<String, dynamic>;
      throw Exception(responseData['error']?['message'] ?? 'Sign in failed.');
    }
    final sessionCookieHeader = response.headers['set-cookie'];
    if (sessionCookieHeader != null) {
      _sessionCookie = sessionCookieHeader.split(';').first;
    }
    final responseData = jsonDecode(response.body) as Map<String, dynamic>;
    final employeeJson = responseData['employee'] as Map<String, dynamic>;
    return Employee.fromJson(employeeJson);
  }

  Future<AttendanceSummary> getAttendance() async {
    final attendanceJson = await _getJson('/attendance');
    return AttendanceSummary.fromJson(attendanceJson);
  }

  Future<void> submitClockEvent(String eventType) async {
    final response = await _httpClient.post(
      Uri.parse('$baseUrl/api/v1/attendance/clock'),
      headers: _requestHeaders,
      body: jsonEncode({'eventType': eventType}),
    );
    if (response.statusCode < 200 || response.statusCode >= 300) {
      final responseData = jsonDecode(response.body) as Map<String, dynamic>;
      throw Exception(
        responseData['error']?['message'] ?? 'Attendance update failed.',
      );
    }
  }

  void dispose() => _httpClient.close();

  Future<Map<String, dynamic>> _getJson(String apiPath) async {
    final response = await _httpClient.get(
      Uri.parse('$baseUrl/api/v1$apiPath'),
      headers: _requestHeaders,
    );
    if (response.statusCode != 200) {
      throw Exception('Could not load attendance.');
    }
    final responseData = jsonDecode(response.body) as Map<String, dynamic>;
    return responseData;
  }
}
