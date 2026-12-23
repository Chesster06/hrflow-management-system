import 'package:flutter/material.dart';

import '../../Models/employee.dart';
import '../../Shared/app_colors.dart';
import '../../Shared/brand_mark.dart';
import '../../ViewModels/login_view_model.dart';

class LoginPage extends StatefulWidget {
  const LoginPage({
    super.key,
    required this.viewModel,
    required this.onAuthenticated,
    required this.onShowToast,
    required this.onForgotPassword,
  });

  final LoginViewModel viewModel;
  final ValueChanged<Employee> onAuthenticated;
  final ValueChanged<String> onShowToast;
  final VoidCallback onForgotPassword;

  @override
  State<LoginPage> createState() => _LoginPageState();
}

class _LoginPageState extends State<LoginPage> {
  final TextEditingController _employeeIdController = TextEditingController();
  final TextEditingController _passwordController = TextEditingController();

  @override
  void dispose() {
    _employeeIdController.dispose();
    _passwordController.dispose();
    super.dispose();
  }

  void _submitLogin() {
    final employeeId = _employeeIdController.text.trim();
    final password = _passwordController.text;
    final missingFields = [
      if (employeeId.isEmpty) 'employee ID',
      if (password.isEmpty) 'password',
    ];
    if (missingFields.isNotEmpty) {
      widget.onShowToast('Enter ${missingFields.join(' and ')}.');
      return;
    }

    // UI preview only: create a local sample profile without authenticating.
    widget.onAuthenticated(
      Employee(
        employeeId: employeeId,
        name: employeeId.toUpperCase() == 'ADMIN-001'
            ? 'Administrator'
            : employeeId,
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;

    return ListenableBuilder(
      listenable: widget.viewModel,
      builder: (context, _) => Scaffold(
        backgroundColor: Theme.of(context).scaffoldBackgroundColor,
        body: LayoutBuilder(
          builder: (context, constraints) => SingleChildScrollView(
            physics: const ClampingScrollPhysics(),
            child: ConstrainedBox(
              constraints: BoxConstraints(minHeight: constraints.maxHeight),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  SizedBox(
                    height: 240,
                    child: ClipPath(
                      clipper: _LoginHeaderClipper(),
                      child: Container(
                        padding: const EdgeInsets.fromLTRB(26, 50, 26, 24),
                        decoration: const BoxDecoration(
                          gradient: LinearGradient(
                            begin: Alignment.topLeft,
                            end: Alignment.bottomRight,
                            colors: [
                              Color(0xFF4388F3),
                              Color(0xFF0962D8),
                              Color(0xFF1748C8),
                            ],
                          ),
                        ),
                        child: const Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              children: [
                                BrandMark(size: 34),
                                SizedBox(width: 10),
                                Text(
                                  'HRMS',
                                  style: TextStyle(
                                    color: Colors.white,
                                    fontWeight: FontWeight.w700,
                                    fontSize: 16,
                                    letterSpacing: .5,
                                  ),
                                ),
                              ],
                            ),
                            Spacer(),
                            Text(
                              'Welcome back,',
                              style: TextStyle(
                                color: Colors.white,
                                fontSize: 15,
                                fontWeight: FontWeight.w500,
                              ),
                            ),
                            Text(
                              'Log in!',
                              style: TextStyle(
                                color: Colors.white,
                                fontSize: 36,
                                height: 1.1,
                                fontWeight: FontWeight.w800,
                                letterSpacing: -.6,
                              ),
                            ),
                            SizedBox(height: 62),
                          ],
                        ),
                      ),
                    ),
                  ),
                  Padding(
                    padding: const EdgeInsets.fromLTRB(24, 34, 24, 28),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        Text(
                          'Sign in to your workspace',
                          style: TextStyle(
                            color: colors.onSurfaceVariant,
                            fontSize: 13,
                          ),
                        ),
                        const SizedBox(height: 24),
                        _buildInputField(
                          textController: _employeeIdController,
                          fieldLabel: 'EMPLOYEE ID',
                          fieldIcon: Icons.badge_outlined,
                          textInputAction: TextInputAction.next,
                        ),
                        const SizedBox(height: 17),
                        _buildInputField(
                          textController: _passwordController,
                          fieldLabel: 'PASSWORD',
                          fieldIcon: Icons.lock_outline_rounded,
                          isObscured: !widget.viewModel.isPasswordVisible,
                          textInputAction: TextInputAction.done,
                          onSubmitted: (_) => _submitLogin(),
                          suffixWidget: IconButton(
                            tooltip: widget.viewModel.isPasswordVisible
                                ? 'Hide password'
                                : 'Show password',
                            onPressed:
                                widget.viewModel.togglePasswordVisibility,
                            icon: Icon(
                              widget.viewModel.isPasswordVisible
                                  ? Icons.visibility_off_outlined
                                  : Icons.visibility_outlined,
                              size: 19,
                              color: colors.onSurfaceVariant,
                            ),
                          ),
                        ),
                        const SizedBox(height: 9),
                        Row(
                          children: [
                            Checkbox(
                              value: widget.viewModel.isRememberMeEnabled,
                              activeColor: brandBlue,
                              onChanged: (isEnabled) {
                                if (isEnabled != null) {
                                  widget.viewModel.setRememberMeEnabled(
                                    isEnabled,
                                  );
                                }
                              },
                              visualDensity: VisualDensity.compact,
                            ),
                            Text(
                              'Remember me',
                              style: TextStyle(
                                fontSize: 12,
                                color: colors.onSurfaceVariant,
                              ),
                            ),
                            const Spacer(),
                            TextButton(
                              onPressed: widget.onForgotPassword,
                              child: Text(
                                'Forgot password?',
                                style: TextStyle(
                                  fontSize: 12,
                                  color: colors.onSurface,
                                ),
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 24),
                        SizedBox(
                          height: 48,
                          child: FilledButton(
                            onPressed: _submitLogin,
                            style: FilledButton.styleFrom(
                              backgroundColor: brandBlue,
                              foregroundColor: Colors.white,
                              elevation: 0,
                              splashFactory: InkRipple.splashFactory,
                              overlayColor: Colors.white.withValues(alpha: .2),
                              shape: RoundedRectangleBorder(
                                borderRadius: BorderRadius.circular(13),
                              ),
                            ),
                            child: const Text(
                              'Log in',
                              style: TextStyle(
                                fontSize: 15,
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildInputField({
    required TextEditingController textController,
    required String fieldLabel,
    required IconData fieldIcon,
    bool isObscured = false,
    TextInputAction? textInputAction,
    ValueChanged<String>? onSubmitted,
    Widget? suffixWidget,
  }) => TextField(
    controller: textController,
    obscureText: isObscured,
    textInputAction: textInputAction,
    onSubmitted: onSubmitted,
    style: TextStyle(color: Theme.of(context).colorScheme.onSurface),
    decoration: InputDecoration(
      labelText: fieldLabel,
      labelStyle: TextStyle(
        fontSize: 11,
        color: Theme.of(context).colorScheme.onSurfaceVariant,
        fontWeight: FontWeight.w600,
      ),
      prefixIcon: Icon(fieldIcon, size: 19, color: brandBlue),
      suffixIcon: suffixWidget,
      contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 15),
      enabledBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(12),
        borderSide: BorderSide(color: Theme.of(context).colorScheme.outline),
      ),
      focusedBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(12),
        borderSide: const BorderSide(color: brandBlue, width: 1.5),
      ),
    ),
  );
}

class _LoginHeaderClipper extends CustomClipper<Path> {
  @override
  Path getClip(Size size) => Path()
    ..lineTo(0, size.height * .78)
    ..cubicTo(
      size.width * .16,
      size.height * .92,
      size.width * .42,
      size.height * .82,
      size.width * .62,
      size.height * .48,
    )
    ..cubicTo(
      size.width * .77,
      size.height * .18,
      size.width * .91,
      size.height * .33,
      size.width,
      size.height * .15,
    )
    ..lineTo(size.width, 0)
    ..close();

  @override
  bool shouldReclip(covariant CustomClipper<Path> oldClipper) => false;
}
