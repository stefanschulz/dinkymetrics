<?php

/**
 * @package     TheLoom.Module
 * @subpackage  Site.DinkyMetrics
 *
 * @copyright   Copyright (C) 2026 The Loom / Stefan Schulz. All rights reserved.
 * @license     GNU General Public License version 3 or later; see LICENSE.txt
 * @link        https://www.the-loom.de
 */

namespace TheLoom\Module\DinkyMetrics\Site\Helper;

// phpcs:disable PSR1.Files.SideEffects
\defined('_JEXEC') or die;
// phpcs:enable PSR1.Files.SideEffects

/**
 * What a figure's configured link may be turned into.
 *
 * Deliberately free of Joomla, so the cases can be unit tested: routing the internal
 * targets is left to the caller.
 */
final class LinkTarget
{
    public const INTERNAL = 'internal';

    public const EXTERNAL = 'external';

    /**
     * @param   string  $link  The configured link, already trimmed.
     *
     * @return  string|null  INTERNAL or EXTERNAL, or null when the value must not become a link.
     */
    public static function classify(string $link): ?string
    {
        // Browsers drop some control characters before they read the scheme, so a value
        // carrying one is never taken at face value.
        if ($link === '' || preg_match('/[\x00-\x1F\x7F]/', $link)) {
            return null;
        }

        // Not parse_url(): it gives up on forms such as "javascript:///x", and a value
        // without a readable scheme would pass for a relative one.
        $scheme = preg_match('~^([a-z][a-z0-9+.\-]*):~i', $link, $match) ? strtolower($match[1]) : '';

        if ($scheme === '') {
            // Any raw whitespace means this was never a URL — a real path would carry %20.
            if (preg_match('/\s/', $link)) {
                return null;
            }

            // "//host/…" keeps the page's scheme but leaves the site; browsers read a
            // backslash here like a slash.
            return preg_match('~^[/\\\\]{2}~', $link) ? self::EXTERNAL : self::INTERNAL;
        }

        if ($scheme === 'mailto') {
            return self::EXTERNAL;
        }

        if ($scheme !== 'http' && $scheme !== 'https') {
            return null;
        }

        // Not filter_var(): it rejects every non-ASCII character, which browsers handle.
        return preg_match('/\s/', $link) || (string) parse_url($link, PHP_URL_HOST) === ''
            ? null
            : self::EXTERNAL;
    }
}
