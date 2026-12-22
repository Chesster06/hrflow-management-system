import 'dart:convert';

import 'package:http/http.dart' as http;

class HrflowApi {
  HrflowApi({String? baseUrl})
    : baseUrl =
          baseUrl ??
          const String.fromEnvironment(
            'HRFLOW_URL',
            defaultValue: 'https://rss4479m-4000.asse.devtunnels.ms',
          );
  final String baseUrl;
  String? _cookie;
  Map<String, String>? get _cookieHeader =>
      _cookie == null ? null : {'Cookie': _cookie!};
  Map<String, String> get _headers => {
    'Content-Type': 'application/json',
    ...?_cookieHeader,
    'X-HRFlow': '1',
  };

  Future<Map<String, dynamic>?> session() async {
    final response = await http.get(
      Uri.parse('$baseUrl/api/v1/auth/session'),
      headers: _headers,
    );
    if (response.statusCode != 200) {
      throw Exception('Could not connect to HRFlow.');
    }
    final body = jsonDecode(response.body) as Map<String, dynamic>;
    return body['employee'] as Map<String, dynamic>?;
  }

  Future<Map<String, dynamic>> login(
    String employeeId,
    String password, {
    bool remember = false,
  }) async {
    final response = await http.post(
      Uri.parse('$baseUrl/api/v1/auth/login'),
      headers: _headers,
      body: jsonEncode({
        'employeeId': employeeId,
        'password': password,
        'remember': remember,
      }),
    );
    if (response.statusCode != 200) {
      final body = jsonDecode(response.body) as Map<String, dynamic>;
      throw Exception(body['error']?['message'] ?? 'Sign in failed.');
    }
    final setCookie = response.headers['set-cookie'];
    if (setCookie != null) _cookie = setCookie.split(';').first;
    return (jsonDecode(response.body) as Map<String, dynamic>)['employee']
        as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> attendance() async => _get('/attendance');
  Future<void> clock(String eventType) async {
    final response = await http.post(
      Uri.parse('$baseUrl/api/v1/attendance/clock'),
      headers: _headers,
      body: jsonEncode({'eventType': eventType}),
    );
    if (response.statusCode < 200 || response.statusCode >= 300) {
      final body = jsonDecode(response.body) as Map<String, dynamic>;
      throw Exception(body['error']?['message'] ?? 'Attendance update failed.');
    }
  }

  Future<Map<String, dynamic>> _get(String path) async {
    final response = await http.get(
      Uri.parse('$baseUrl/api/v1$path'),
      headers: _headers,
    );
    if (response.statusCode != 200) {
      throw Exception('Could not load attendance.');
    }
    return jsonDecode(response.body) as Map<String, dynamic>;
  }
}
