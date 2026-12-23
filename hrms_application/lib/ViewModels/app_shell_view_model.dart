import 'dart:async';

import 'package:flutter/foundation.dart';

import '../Models/employee.dart';

class AppShellViewModel extends ChangeNotifier {
  Employee? _signedInEmployee;
  bool _isSplashVisible = true;
  Timer? _splashTimer;

  Employee? get signedInEmployee => _signedInEmployee;
  bool get isAuthenticated => _signedInEmployee != null;
  bool get isSplashVisible => _isSplashVisible;

  void startSplashTimer() {
    _splashTimer?.cancel();
    _splashTimer = Timer(const Duration(milliseconds: 900), () {
      _isSplashVisible = false;
      notifyListeners();
    });
  }

  void setSignedInEmployee(Employee employee) {
    _signedInEmployee = employee;
    notifyListeners();
  }

  void signOut() {
    if (_signedInEmployee == null) return;
    _signedInEmployee = null;
    notifyListeners();
  }

  @override
  void dispose() {
    _splashTimer?.cancel();
    super.dispose();
  }
}
