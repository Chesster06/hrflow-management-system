import 'package:material_ui/material_ui.dart';

import '../../Models/employee.dart';
import '../../Shared/app_colors.dart';
import '../../Shared/brand_mark.dart';
import '../../Shared/press_scale.dart';

class LoginPage extends StatefulWidget {
  const LoginPage({
    super.key,
    required this.onAuthenticated,
    required this.onShowToast,
    required this.onForgotPassword,
  });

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
      if (employeeId.isEmpty) 'username',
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

    return Scaffold(
      backgroundColor: Theme.of(context).scaffoldBackgroundColor,
      body: SingleChildScrollView(
        physics: const ClampingScrollPhysics(),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            RepaintBoundary(
              child: SizedBox(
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
                    hintText: 'Username',
                    trailingIcon: Icons.person_rounded,
                    textInputAction: TextInputAction.next,
                  ),
                  const SizedBox(height: 17),
                  _buildPasswordField(),
                  Align(
                    alignment: Alignment.centerRight,
                    child: TextButton(
                      onPressed: widget.onForgotPassword,
                      child: Text(
                        'Forgot password?',
                        style: TextStyle(
                          color: colors.onSurfaceVariant,
                          fontSize: 12,
                        ),
                      ),
                    ),
                  ),
                  const SizedBox(height: 24),
                  PressScale(
                    child: SizedBox(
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
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildPasswordField() => _buildInputField(
    textController: _passwordController,
    hintText: 'Password',
    trailingIcon: Icons.lock_rounded,
    isObscured: true,
    textInputAction: TextInputAction.done,
    onSubmitted: (_) => _submitLogin(),
  );

  Widget _buildInputField({
    required TextEditingController textController,
    required String hintText,
    required IconData trailingIcon,
    bool isObscured = false,
    TextInputAction? textInputAction,
    ValueChanged<String>? onSubmitted,
  }) => RepaintBoundary(
    child: TextField(
      controller: textController,
      obscureText: isObscured,
      textInputAction: textInputAction,
      onSubmitted: onSubmitted,
      autocorrect: false,
      enableSuggestions: false,
      style: TextStyle(color: Theme.of(context).colorScheme.onSurface),
      decoration: InputDecoration(
        hintText: hintText,
        hintStyle: TextStyle(
          color: Theme.of(context).colorScheme.onSurfaceVariant,
          fontSize: 13,
        ),
        filled: true,
        fillColor: Theme.of(context).colorScheme.surfaceContainerHighest,
        suffixIcon: Icon(
          trailingIcon,
          size: 19,
          color: Theme.of(context).colorScheme.onSurfaceVariant,
        ),
        contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 9),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(9),
          borderSide: BorderSide.none,
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(9),
          borderSide: BorderSide.none,
        ),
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
