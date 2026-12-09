'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { ClosetLayoutEngine } from '@/engine/ClosetLayoutEngine';
import { ClosetSVGRenderer } from '@/renderer/ClosetSVGRenderer';
import { getPreset } from '@/lib/presets';
import { isWalkIn, WOOD_OPTIONS } from '@/lib/design';

const ease = [0.22, 1, 0.36, 1] as const;

/**
 * Exploded vignettes.
 *
 * Three real elevations are drawn by the same renderer used in the studio, then
 * lifted out of the page as cut-out cards. The middle drawing sits forward and
 * the outer two cant back, so the group reads like a wardrobe taken apart rather
 * than three screenshots in a row.
 *
 * Presets are chosen so the three drawings share a working aspect ratio (1.09 /
 * 1.18 / 1.27). Mixed aspects letterbox unevenly and one drawing ends up
 * visibly smaller than the others.
 *
 * Motion is entrance only. The cards settle once on scroll-in and then hold
 * still, so nothing competes with the drawings.
 */
const VIGNETTES = [
  { preset: '6', label: 'Farmhouse wall', note: 'Open shelves beside closed storage.' },
  { preset: '1', label: 'Single wall', note: 'Long hang, double hang, drawers.' },
  { preset: '5', label: 'Studio wall', note: 'Hanging, drawers and open shelving.' },
] as const;

export function VignetteShowcase() {
  const drawings = useMemo(
    () =>
      VIGNETTES.map((vignette) => {
        const config = getPreset(vignette.preset);
        if (!config) return null;
        const layout = new ClosetLayoutEngine(config).calculateLayout();
        const width = isWalkIn(config.closetType)
          ? config.roomDimensions!.roomWidth
          : config.dimensions.width;
        const depth = isWalkIn(config.closetType)
          ? config.roomDimensions!.roomDepth
          : config.dimensions.depth;
        const svg = new ClosetSVGRenderer(layout, {
          idPrefix: `vignette-${vignette.preset}`,
          showDimensions: true,
          showLabels: false,
          style: config.userInfo.stylePreference,
          woodFinish: config.userInfo.woodFinish,
        })
          .renderElevation()
          // The studio anchors drawings top-left so the scale ruler stays true.
          // In a fixed vignette plate there is no ruler to align to, so centre
          // the drawing instead and let the plate hold a uniform height.
          .replace('preserveAspectRatio="xMinYMin meet"', 'preserveAspectRatio="xMidYMid meet"');
        return {
          ...vignette,
          svg,
          finish: WOOD_OPTIONS.find((w) => w.id === config.userInfo.woodFinish)?.name ?? '',
          footprint: `${width} × ${depth} in`,
        };
      }).filter((d): d is NonNullable<typeof d> => d !== null),
    [],
  );

  return (
    <div className="vignette-field">
      <div className="max-w-6xl mx-auto px-6">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.4 }}
          transition={{ duration: 0.8, ease }}
          className="vignette-intro"
        >
          <p className="vignette-eyebrow">Exploded drawings</p>
          <h2 className="vignette-heading">
            The wardrobe,
            <br />
            <em>taken apart.</em>
          </h2>
          <p className="vignette-lede">
            Every layout is drawn from your real dimensions. Each shelf, rail and
            drawer sits in its measured place — ready to print and build from.
          </p>
        </motion.div>

        <div className="vignette-stage">
          {drawings.map((drawing, i) => (
            <motion.article
              key={drawing.preset}
              className="vignette-card"
              data-position={i === 1 ? 'lead' : 'wing'}
              initial={{ opacity: 0, y: 34 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.9, delay: i * 0.12, ease }}
            >
              <div className="vignette-plate-wrap">
                <div className="vignette-plate">
                  <div
                    className="vignette-art"
                    role="img"
                    aria-label={`${drawing.label} closet front elevation`}
                    dangerouslySetInnerHTML={{ __html: drawing.svg }}
                  />
                </div>
              </div>
              <div className="vignette-caption">
                <span className="vignette-index">
                  {String(i + 1).padStart(2, '0')} / {String(drawings.length).padStart(2, '0')}
                </span>
                <h3>{drawing.label}</h3>
                <p>{drawing.note}</p>
                <dl>
                  <div>
                    <dt>Footprint</dt>
                    <dd>{drawing.footprint}</dd>
                  </div>
                  <div>
                    <dt>Finish</dt>
                    <dd>{drawing.finish}</dd>
                  </div>
                </dl>
              </div>
            </motion.article>
          ))}
        </div>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.5 }}
          transition={{ duration: 0.7, delay: 0.15, ease }}
          className="vignette-foot"
        >
          <p className="vignette-note">
            Front elevations from the generated layout. Verify measurements and
            installation details with your builder.
          </p>
          <Link href="/gallery" className="vignette-link">
            Open the design collection <ArrowRight size={15} />
          </Link>
        </motion.div>
      </div>
    </div>
  );
}
