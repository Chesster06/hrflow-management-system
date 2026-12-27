import 'package:material_ui/material_ui.dart';

import '../../Shared/brand_mark.dart';

class SplashPage extends StatelessWidget {
  const SplashPage({super.key});

  @override
  Widget build(BuildContext context) => Scaffold(
    body: DecoratedBox(
      decoration: const BoxDecoration(
        gradient: LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [Color(0xFF1477EE), Color(0xFF0962D8), Color(0xFF123E9F)],
        ),
      ),
      child: Stack(
        fit: StackFit.expand,
        children: [
          const Positioned(
            top: -130,
            right: -95,
            child: _SplashDecorationCircle(diameter: 310),
          ),
          const Positioned(
            bottom: -155,
            left: -120,
            child: _SplashDecorationCircle(diameter: 340),
          ),
          SafeArea(
            child: Center(
              child: TweenAnimationBuilder<double>(
                tween: Tween<double>(begin: 0, end: 1),
                duration: const Duration(milliseconds: 700),
                curve: Curves.easeOutCubic,
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Container(
                      width: 82,
                      height: 82,
                      alignment: Alignment.center,
                      decoration: BoxDecoration(
                        color: Colors.white,
                        borderRadius: BorderRadius.all(Radius.circular(24)),
                      ),
                      child: const BrandMark(size: 68),
                    ),
                    SizedBox(height: 24),
                    Text(
                      'HRMS',
                      style: TextStyle(
                        color: Colors.white,
                        fontSize: 34,
                        fontWeight: FontWeight.w800,
                        letterSpacing: .8,
                      ),
                    ),
                    SizedBox(height: 7),
                    Text(
                      'MANAGEMENT SYSTEM',
                      style: TextStyle(
                        color: Color(0xFFDCEBFF),
                        fontSize: 11,
                        fontWeight: FontWeight.w600,
                        letterSpacing: 2,
                      ),
                    ),
                  ],
                ),
                builder: (context, animationValue, child) => Opacity(
                  opacity: animationValue,
                  child: Transform.translate(
                    offset: Offset(0, 14 * (1 - animationValue)),
                    child: child,
                  ),
                ),
              ),
            ),
          ),
        ],
      ),
    ),
  );
}

class _SplashDecorationCircle extends StatelessWidget {
  const _SplashDecorationCircle({required this.diameter});

  final double diameter;

  @override
  Widget build(BuildContext context) => IgnorePointer(
    child: Container(
      width: diameter,
      height: diameter,
      decoration: BoxDecoration(
        shape: BoxShape.circle,
        border: Border.all(
          color: Colors.white.withValues(alpha: .08),
          width: 1,
        ),
        color: Colors.white.withValues(alpha: .035),
      ),
    ),
  );
}
