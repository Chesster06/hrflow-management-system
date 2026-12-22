import 'package:flutter/foundation.dart';

import '../Models/employee.dart';
import '../Services/hrflow_api.dart';

class LoginViewModel extends ChangeNotifier {
  LoginViewModel(this._hrflowApi);

  final HrflowApi _hrflowApi;

  bool _isBusy = false;
  bool _isRememberMeEnabled = true;
  bool _isPasswordVisible = false;
  String? _errorMessage;

  bool get isBusy => _isBusy;
  bool get isRememberMeEnabled => _isRememberMeEnabled;
  bool get isPasswordVisible => _isPasswordVisible;

  String? takeErrorMessage() {
    final errorMessage = _errorMessage;
    _errorMessage = null;
    return errorMessage;
  }

  void setRememberMeEnabled(bool isEnabled) {
    if (_isRememberMeEnabled == isEnabled) return;
    _isRememberMeEnabled = isEnabled;
    notifyListeners();
  }

  void togglePasswordVisibility() {
    _isPasswordVisible = !_isPasswordVisible;
    notifyListeners();
  }

  Future<Employee?> signIn({
    required String employeeId,
    required String password,
  }) async {
    if (_isBusy) return null;

    _isBusy = true;
    _errorMessage = null;
    notifyListeners();

    try {
      return await _hrflowApi.signIn(
        employeeId,
        password,
        rememberMe: _isRememberMeEnabled,
      );
    } catch (exception) {
      _errorMessage = exception.toString().replaceFirst('Exception: ', '');
      return null;
    } finally {
      _isBusy = false;
      notifyListeners();
    }
  }
}
