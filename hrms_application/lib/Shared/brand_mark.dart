import 'package:material_ui/material_ui.dart';

import 'app_colors.dart';

class BrandMark extends StatelessWidget {
  const BrandMark({super.key, this.size = 34});

  final double size;

  @override
  Widget build(BuildContext context) => Container(
    width: size,
    height: size,
    padding: EdgeInsets.all(size * .15),
    decoration: BoxDecoration(
      color: brandBlue,
      borderRadius: BorderRadius.circular(size * .23),
    ),
    child: Row(
      children: [
        Expanded(
          child: Container(
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(size * .2),
            ),
          ),
        ),
        SizedBox(width: size * .08),
        Expanded(
          child: Column(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Expanded(
                child: Container(
                  decoration: BoxDecoration(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(size * .16),
                  ),
                ),
              ),
              SizedBox(height: size * .08),
              Expanded(
                child: Container(
                  decoration: BoxDecoration(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(size * .16),
                  ),
                ),
              ),
            ],
          ),
        ),
      ],
    ),
  );
}
