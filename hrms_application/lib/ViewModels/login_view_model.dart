import 'package:flutter/foundation.dart';

class LoginViewModel extends ChangeNotifier {
  bool _isRememberMeEnabled = true;
  bool _isPasswordVisible = false;

  bool get isRememberMeEnabled => _isRememberMeEnabled;
  bool get isPasswordVisible => _isPasswordVisible;

  void setRememberMeEnabled(bool isEnabled) {
    if (_isRememberMeEnabled == isEnabled) return;
    _isRememberMeEnabled = isEnabled;
    notifyListeners();
  }

  void togglePasswordVisibility() {
    _isPasswordVisible = !_isPasswordVisible;
    notifyListeners();
  }
}
