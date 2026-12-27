import 'dart:math' as math;
import 'dart:ui' as ui;

import 'package:material_ui/material_ui.dart';

import '../../Shared/app_colors.dart';
import '../../Shared/app_preferences.dart';
import '../../Shared/press_scale.dart';

enum DashboardTab {
  home('Home', Icons.home_outlined, Icons.home_rounded),
  notifications(
    'Notifications',
    Icons.notifications_none_rounded,
    Icons.notifications_rounded,
  ),
  website('Website', Icons.language_rounded, Icons.language_rounded),
  profile('Profile', Icons.person_outline_rounded, Icons.person_rounded);

  const DashboardTab(this.label, this.icon, this.activeIcon);

  final String label;
  final IconData icon;
  final IconData activeIcon;
}

const _barTop = 23.0;
const _barHeight = 60.0;
const _controlsHeight = 68.0;

class DashboardNavigation extends StatelessWidget {
  const DashboardNavigation({
    super.key,
    required this.selected,
    required this.onSelected,
  });

  final DashboardTab selected;
  final ValueChanged<DashboardTab> onSelected;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final insets = MediaQuery.paddingOf(context);
    final reduceMotion = MediaQuery.disableAnimationsOf(context);
    final fade = reduceMotion
        ? Duration.zero
        : const Duration(milliseconds: 160);
    final controls = Row(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        for (final tab in DashboardTab.values) _buildItem(tab, colors, fade),
      ],
    );

    return RepaintBoundary(
      child: SizedBox(
        height: _barTop + _barHeight + math.max(20, insets.bottom + 10),
        child: LayoutBuilder(
          builder: (context, constraints) {
            final width = constraints.maxWidth;
            final sidePadding = math.max(
              14.0,
              math.max(insets.left, insets.right) + 8,
            );
            final navWidth = (width - sidePadding * 2).clamp(0.0, 560.0);
            final navLeft = (width - navWidth) / 2;
            final slotWidth = navWidth / DashboardTab.values.length;

            return TweenAnimationBuilder<_Motion>(
              tween: _LiquidTween(selected.index),
              duration: reduceMotion
                  ? Duration.zero
                  : const Duration(milliseconds: 380),
              child: IgnorePointer(
                child: AnimatedSwitcher(
                  duration: fade,
                  child: Icon(
                    selected.activeIcon,
                    key: ValueKey(selected),
                    color: Colors.white,
                    size: 23,
                  ),
                ),
              ),
              builder: (context, motion, icon) {
                final center = Offset(
                  navLeft + (motion.position + .5) * slotWidth,
                  _barTop - 2 * motion.stretch,
                );

                return CustomPaint(
                  painter: _NavigationPainter(
                    navLeft: navLeft,
                    navWidth: navWidth,
                    center: center,
                    stretch: motion.stretch,
                  ),
                  child: Stack(
                    clipBehavior: Clip.none,
                    children: [
                      Positioned.fill(
                        child: ClipPath(
                          clipper: _NavigationShapeClipper(
                            navLeft: navLeft,
                            navWidth: navWidth,
                            center: center,
                            stretch: motion.stretch,
                          ),
                          child: BackdropFilter(
                            filter: ui.ImageFilter.blur(sigmaX: 8, sigmaY: 8),
                            child: ColoredBox(
                              color: colors.surface.withValues(alpha: .80),
                            ),
                          ),
                        ),
                      ),
                      Positioned(
                        left: navLeft,
                        top: 0,
                        width: navWidth,
                        height: _controlsHeight,
                        child: controls,
                      ),
                      Positioned.fromRect(
                        rect: Rect.fromCenter(
                          center: center,
                          width: 42 + 16 * motion.stretch,
                          height: 42 - 6 * motion.stretch,
                        ),
                        child: DecoratedBox(
                          decoration: BoxDecoration(
                            color: brandBlue,
                            shape: BoxShape.circle,
                            boxShadow: [
                              BoxShadow(
                                color: brandBlue.withValues(alpha: .34),
                                blurRadius: 5,
                              ),
                            ],
                          ),
                          child: Center(
                            child: SizedBox(
                              width: 24,
                              height: 24,
                              child: icon!,
                            ),
                          ),
                        ),
                      ),
                    ],
                  ),
                );
              },
            );
          },
        ),
      ),
    );
  }

  Widget _buildItem(DashboardTab tab, ColorScheme colors, Duration fade) {
    final active = selected == tab;
    final label = AppPreferences.instance.text(tab.label);

    return Expanded(
      child: Semantics(
        label: label,
        button: true,
        selected: active,
        child: PressScale(
          child: Material(
            type: MaterialType.transparency,
            child: InkWell(
              onTap: () => onSelected(tab),
              borderRadius: BorderRadius.circular(24),
              hoverColor: Colors.transparent,
              focusColor: Colors.transparent,
              highlightColor: Colors.transparent,
              splashColor: Colors.transparent,
              splashFactory: NoSplash.splashFactory,
              child: ExcludeSemantics(
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(4, 44, 4, 0),
                  child: AnimatedSwitcher(
                    duration: fade,
                    child: active
                        ? FittedBox(
                            fit: BoxFit.scaleDown,
                            child: Text(
                              label,
                              maxLines: 1,
                              style: TextStyle(
                                color: colors.onSurface,
                                fontSize: 12,
                                fontWeight: FontWeight.w600,
                              ),
                            ),
                          )
                        : Icon(
                            tab.icon,
                            size: 23,
                            color: colors.onSurfaceVariant,
                          ),
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

typedef _Motion = ({double position, double stretch});

class _LiquidTween extends Tween<_Motion> {
  _LiquidTween(int index)
    : super(end: (position: index.toDouble(), stretch: 0.0));

  @override
  _Motion lerp(double t) {
    final start = begin!;
    final distance = end!.position - start.position;
    final progress = Curves.easeInOut.transform(t);
    final remainingStretch = start.stretch * (1 - progress);
    final swell = 4 * progress * (1 - progress) * math.min(1.0, distance.abs());

    return (
      position: start.position + distance * progress,
      stretch: remainingStretch + (1 - remainingStretch) * swell,
    );
  }
}

class _NavigationPainter extends CustomPainter {
  const _NavigationPainter({
    required this.navLeft,
    required this.navWidth,
    required this.center,
    required this.stretch,
  });

  final double navLeft;
  final double navWidth;
  final Offset center;
  final double stretch;

  @override
  void paint(Canvas canvas, Size size) {
    final bar = _buildNavigationPath(navLeft, navWidth, center, stretch);
    canvas.drawShadow(bar, const Color(0x40182940), 7, true);
  }

  @override
  bool shouldRepaint(_NavigationPainter oldDelegate) =>
      navLeft != oldDelegate.navLeft ||
      navWidth != oldDelegate.navWidth ||
      center != oldDelegate.center ||
      stretch != oldDelegate.stretch;
}

class _NavigationShapeClipper extends CustomClipper<Path> {
  const _NavigationShapeClipper({
    required this.navLeft,
    required this.navWidth,
    required this.center,
    required this.stretch,
  });

  final double navLeft;
  final double navWidth;
  final Offset center;
  final double stretch;

  @override
  Path getClip(Size size) =>
      _buildNavigationPath(navLeft, navWidth, center, stretch);

  @override
  bool shouldReclip(_NavigationShapeClipper oldClipper) =>
      navLeft != oldClipper.navLeft ||
      navWidth != oldClipper.navWidth ||
      center != oldClipper.center ||
      stretch != oldClipper.stretch;
}

Path _buildNavigationPath(
  double navLeft,
  double navWidth,
  Offset center,
  double stretch,
) {
  final right = navLeft + navWidth;
  final cornerRadius = math.min(30.0, _barHeight / 2);
  const topCornerRadius = 8.0;
  final availableLeft = center.dx - navLeft - topCornerRadius;
  final availableRight = right - center.dx - topCornerRadius;
  final halfWidth = math.min(
    28 + 8 * stretch,
    math.max(topCornerRadius, math.min(availableLeft, availableRight)),
  );
  final notchBottom = _barTop + 27 - 5 * stretch;

  return Path()
    ..moveTo(navLeft + topCornerRadius, _barTop)
    ..lineTo(center.dx - halfWidth, _barTop)
    ..cubicTo(
      center.dx - halfWidth * .52,
      _barTop,
      center.dx - halfWidth * .6,
      notchBottom,
      center.dx,
      notchBottom,
    )
    ..cubicTo(
      center.dx + halfWidth * .6,
      notchBottom,
      center.dx + halfWidth * .52,
      _barTop,
      center.dx + halfWidth,
      _barTop,
    )
    ..lineTo(right - topCornerRadius, _barTop)
    ..quadraticBezierTo(right, _barTop, right, _barTop + topCornerRadius)
    ..lineTo(right, _barTop + _barHeight - cornerRadius)
    ..quadraticBezierTo(
      right,
      _barTop + _barHeight,
      right - cornerRadius,
      _barTop + _barHeight,
    )
    ..lineTo(navLeft + cornerRadius, _barTop + _barHeight)
    ..quadraticBezierTo(
      navLeft,
      _barTop + _barHeight,
      navLeft,
      _barTop + _barHeight - cornerRadius,
    )
    ..lineTo(navLeft, _barTop + topCornerRadius)
    ..quadraticBezierTo(navLeft, _barTop, navLeft + topCornerRadius, _barTop)
    ..close();
}
