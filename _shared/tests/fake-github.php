<?php
// Test only: answers GitHub API calls with a fixed list of releases for all three sites.
add_filter( 'pre_http_request', function ( $pre, $args, $url ) {
	if ( false === strpos( $url, 'api.github.com' ) ) { return $pre; }
	$GLOBALS["FAKE_GH_CALLS"][] = array( $url, wp_json_encode( $args["headers"] ) );
	$rel = function ( $tag, $asset, $draft = false, $pre = false ) {
		return array( 'tag_name' => $tag, 'name' => $tag, 'draft' => $draft, 'prerelease' => $pre, 'created_at' => '2026-12-01T10:00:00Z',
			'zipball_url' => 'https://api.github.com/zipball/' . $tag, 'body' => 'Notes for ' . $tag,
			'assets' => array( array( 'name' => $asset, 'url' => 'https://api.github.com/repos/o/r/releases/assets/' . $tag, 'browser_download_url' => 'https://github.com/dl/' . $tag . '/' . $asset, 'download_count' => 0 ) ) );
	};
	if ( preg_match( '#/releases(\?|$)#', $url ) ) {
		$body = array(
			$rel( 'v1.1.20261203.0800', 'coney-site.zip' ),
			$rel( 'v1.3.20261202.0900', 'conify-site.zip', false, true ),   // pre-release: must be skipped
			$rel( 'v1.0.20261201.1000', 'coney-site.zip' ),
			$rel( 'v1.3.20261201.0900', 'conify-site.zip' ),                 // expected for Conify
			$rel( 'v1.3.20261130.0900', 'conify-site.zip' ),
		);
		return array( 'headers' => array(), 'body' => wp_json_encode( $body ), 'response' => array( 'code' => 200, 'message' => 'OK' ), 'cookies' => array() );
	}
	return array( 'headers' => array(), 'body' => '{"message":"Not Found"}', 'response' => array( 'code' => 404, 'message' => 'Not Found' ), 'cookies' => array() );
}, 10, 3 );
