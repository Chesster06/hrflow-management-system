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

  Future<void> _submitLogin() async {
    if (widget.viewModel.isBusy) return;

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

    final employee = await widget.viewModel.signIn(
      employeeId: employeeId,
      password: password,
    );
    if (!mounted) return;

    if (employee != null) {
      widget.onAuthenticated(employee);
      return;
    }

    widget.onShowToast(
      widget.viewModel.takeErrorMessage() ?? 'Sign in failed.',
    );
  }

  @override
  Widget build(BuildContext context) => ListenableBuilder(
    listenable: widget.viewModel,
    builder: (context, _) => Scaffold(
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
                      const Text(
                        'Sign in to your workspace',
                        style: TextStyle(
                          color: Color(0xFF64748B),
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
                          onPressed: widget.viewModel.togglePasswordVisibility,
                          icon: Icon(
                            widget.viewModel.isPasswordVisible
                                ? Icons.visibility_off_outlined
                                : Icons.visibility_outlined,
                            size: 19,
                            color: const Color(0xFF66758B),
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
                          const Text(
                            'Remember me',
                            style: TextStyle(
                              fontSize: 12,
                              color: Color(0xFF475569),
                            ),
                          ),
                          const Spacer(),
                          TextButton(
                            onPressed: widget.onForgotPassword,
                            child: const Text(
                              'Forgot password?',
                              style: TextStyle(fontSize: 12, color: brandNavy),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 24),
                      SizedBox(
                        height: 48,
                        child: FilledButton(
                          onPressed: widget.viewModel.isBusy
                              ? null
                              : _submitLogin,
                          style: FilledButton.styleFrom(
                            backgroundColor: brandBlue,
                            foregroundColor: Colors.white,
                            elevation: 0,
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(13),
                            ),
                          ),
                          child: AnimatedSwitcher(
                            duration: const Duration(milliseconds: 160),
                            transitionBuilder: (child, animation) =>
                                FadeTransition(
                                  opacity: animation,
                                  child: ScaleTransition(
                                    scale: Tween<double>(
                                      begin: .96,
                                      end: 1,
                                    ).animate(animation),
                                    child: child,
                                  ),
                                ),
                            child: widget.viewModel.isBusy
                                ? const SizedBox(
                                    key: ValueKey('login-progress'),
                                    width: 20,
                                    height: 20,
                                    child: CircularProgressIndicator(
                                      strokeWidth: 2,
                                      color: Colors.white,
                                    ),
                                  )
                                : const Text(
                                    key: ValueKey('login-label'),
                                    'Log in',
                                    style: TextStyle(
                                      fontSize: 15,
                                      fontWeight: FontWeight.w700,
                                    ),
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
    decoration: InputDecoration(
      labelText: fieldLabel,
      labelStyle: const TextStyle(
        fontSize: 11,
        color: Color(0xFF46566D),
        fontWeight: FontWeight.w600,
      ),
      prefixIcon: Icon(fieldIcon, size: 19, color: brandBlue),
      suffixIcon: suffixWidget,
      contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 15),
      enabledBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(12),
        borderSide: const BorderSide(color: Color(0xFFCED8E6)),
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
