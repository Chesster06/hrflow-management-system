import 'package:flutter/material.dart';

import '../Models/employee.dart';
import '../Services/hrflow_api.dart';
import '../Shared/toast_overlay.dart';
import '../ViewModels/app_shell_view_model.dart';
import '../ViewModels/dashboard_view_model.dart';
import '../ViewModels/login_view_model.dart';
import 'DashboardPage/dashboard_page.dart';
import 'LoginPage/login_page.dart';
import 'SplashPage/splash_page.dart';

class AppShellView extends StatefulWidget {
  const AppShellView({super.key});

  @override
  State<AppShellView> createState() => _AppShellViewState();
}

class _AppShellViewState extends State<AppShellView> {
  late final HrflowApi _hrflowApi;
  late final AppShellViewModel _appShellViewModel;
  late final LoginViewModel _loginViewModel;
  late final DashboardViewModel _dashboardViewModel;
  OverlayEntry? _toastOverlayEntry;

  @override
  void initState() {
    super.initState();
    _hrflowApi = HrflowApi();
    _appShellViewModel = AppShellViewModel();
    _loginViewModel = LoginViewModel(_hrflowApi);
    _dashboardViewModel = DashboardViewModel(_hrflowApi);
    _appShellViewModel.startSplashTimer();
  }

  @override
  void dispose() {
    _removeToast();
    _appShellViewModel.dispose();
    _loginViewModel.dispose();
    _dashboardViewModel.dispose();
    _hrflowApi.dispose();
    super.dispose();
  }

  void _handleAuthentication(Employee employee) {
    _appShellViewModel.setSignedInEmployee(employee);
  }

  void _showForgotPasswordDialog() {
    showDialog<void>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: const Text('Forgot password?'),
        content: const Text(
          'Contact your HRFlow administrator to reset your password.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(dialogContext),
            child: const Text('Close'),
          ),
        ],
      ),
    );
  }

  void _showToast(String message) {
    if (!mounted) return;
    _removeToast();

    late final OverlayEntry newToastEntry;
    newToastEntry = OverlayEntry(
      builder: (context) => ToastOverlay(
        message: message,
        onDismiss: () {
          if (!identical(_toastOverlayEntry, newToastEntry)) return;
          _toastOverlayEntry = null;
          newToastEntry.remove();
          newToastEntry.dispose();
        },
      ),
    );
    _toastOverlayEntry = newToastEntry;
    Overlay.of(context, rootOverlay: true).insert(newToastEntry);
  }

  void _removeToast() {
    final activeToastEntry = _toastOverlayEntry;
    if (activeToastEntry == null) return;
    _toastOverlayEntry = null;
    activeToastEntry.remove();
    activeToastEntry.dispose();
  }

  @override
  Widget build(BuildContext context) => ListenableBuilder(
    listenable: _appShellViewModel,
    builder: (context, _) {
      final signedInEmployee = _appShellViewModel.signedInEmployee;
      final isSplashVisible = _appShellViewModel.isSplashVisible;
      final Widget activePage;
      if (signedInEmployee == null) {
        activePage = LoginPage(
          key: const ValueKey('login-page'),
          viewModel: _loginViewModel,
          onAuthenticated: _handleAuthentication,
          onShowToast: _showToast,
          onForgotPassword: _showForgotPasswordDialog,
        );
      } else {
        activePage = DashboardPage(
          key: const ValueKey('dashboard-page'),
          employee: signedInEmployee,
          viewModel: _dashboardViewModel,
          onShowToast: _showToast,
        );
      }

      return Stack(
        fit: StackFit.expand,
        children: [
          Positioned.fill(
            child: AnimatedOpacity(
              opacity: isSplashVisible ? 0 : 1,
              duration: const Duration(milliseconds: 520),
              curve: Curves.easeInOutCubic,
              child: AnimatedSwitcher(
                duration: const Duration(milliseconds: 320),
                switchInCurve: Curves.easeOutCubic,
                switchOutCurve: Curves.easeInCubic,
                transitionBuilder: (child, animation) =>
                    FadeTransition(opacity: animation, child: child),
                child: activePage,
              ),
            ),
          ),
          Positioned.fill(
            child: IgnorePointer(
              ignoring: !isSplashVisible,
              child: AnimatedOpacity(
                opacity: isSplashVisible ? 1 : 0,
                duration: const Duration(milliseconds: 520),
                curve: Curves.easeInOutCubic,
                child: const SplashPage(key: ValueKey('splash-page')),
              ),
            ),
          ),
        ],
      );
    },
  );
}
