<?php

/**
 * @package     TheLoom.Module
 * @subpackage  Site.DinkyMetrics
 *
 * @copyright   Copyright (C) 2026 The Loom / Stefan Schulz. All rights reserved.
 * @license     GNU General Public License version 3 or later; see LICENSE.txt
 * @link        https://www.the-loom.de
 */

namespace TheLoom\Module\DinkyMetrics\Tests;

use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;
use TheLoom\Module\DinkyMetrics\Site\Helper\LinkTarget;

final class LinkTargetTest extends TestCase
{
    /**
     * @return  array<string, array{0: string, 1: string|null}>
     */
    public static function links(): array
    {
        $internal = LinkTarget::INTERNAL;
        $external = LinkTarget::EXTERNAL;

        return [
            'route'                      => ['index.php?option=com_content&view=article&id=1&a=2', $internal],
            'path with query'            => ['/pfad?a=1&b=2', $internal],
            'anchor'                     => ['#anker', $internal],
            'colon in the query'         => ['index.php?option=com_search&q=a:b', $internal],
            'https'                      => ['https://example.org/?a=1&b=2', $external],
            'http'                       => ['http://example.org/', $external],
            'mailto'                     => ['mailto:info@example.com', $external],
            'umlaut in the path'         => ['https://de.wikipedia.org/wiki/Österreich', $external],
            'umlaut in the host'         => ['https://münchen.de/', $external],
            'bytes 0x85 and 0xA0'        => ['https://example.org/à-Å', $external],
            'protocol-relative'          => ['//example.com/x', $external],
            'protocol-relative, slashed' => ['/\\example.com/x', $external],

            'empty'                      => ['', null],
            'javascript'                 => ['javascript:alert(1)', null],
            'javascript, empty host'     => ['javascript:///%0aalert(1)', null],
            'javascript, port only'      => ['javascript://:80/%0aalert(1)', null],
            'javascript, mixed case'     => ['JaVaScRiPt:///x', null],
            'vbscript'                   => ['vbscript:///x', null],
            'data'                       => ['data:text/html,x', null],
            'leading control character'  => ["\x01javascript:alert(1)", null],
            'tab inside the scheme'      => ["java\tscript:alert(1)", null],
            'tel'                        => ['tel:+49123', null],
            'https without a host'       => ['https://', null],
            'https with a space'         => ['https://example.org/a b', null],
            'not a url'                  => ['not a url', null],
        ];
    }

    #[DataProvider('links')]
    public function testClassify(string $link, ?string $expected): void
    {
        self::assertSame($expected, LinkTarget::classify($link));
    }
}
