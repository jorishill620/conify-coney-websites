<?php
/**
 * Shared by the Conify, Coney and processmining.nu site plugins. Do not edit inside a
 * plugin folder: the source is _shared/wordpress/site-tools.php in the repository, and
 * each plugin build copies it in.
 *
 * Three things:
 *   1. Updates from GitHub. Each plugin listens to its own version range in the
 *      repository's GitHub Releases, so a new release shows up under Plugins as a normal
 *      update. Needs a read-only GitHub token in wp-config.php:
 *          define( 'SITE_UPDATES_GITHUB_TOKEN', 'github_pat_…' );
 *      Without it nothing changes: uploading the .zip by hand keeps working.
 *   2. A notice bar ("Melding") above every page, set on the plugin's "Melding en updates"
 *      screen. For urgent messages when no new release can be made.
 *   3. Staging hosts (stage1., stage2., staging.) always send noindex, and update this
 *      plugin automatically.
 */

defined( 'ABSPATH' ) || exit;

if ( ! class_exists( 'Site_Tools' ) ) :

final class Site_Tools {

	/** @var array plugin settings, see boot() */
	private $c;

	/** @var object|null the GitHub update checker, when a token is set */
	public $checker = null;

	/** @var Site_Tools[] one per plugin, by slug */
	public static $instances = array();

	/**
	 * @param array $config file, slug, name, menu (parent admin menu slug),
	 *                      channel (regex on the version, e.g. '/^1\.3\./'), version
	 */
	public static function boot( array $config ) {
		$tools = new self();
		$tools->c = $config + array( 'repo' => 'jorishill620/conify-coney-websites' );
		if ( defined( 'SITE_UPDATES_REPO' ) && SITE_UPDATES_REPO ) {
			$tools->c['repo'] = SITE_UPDATES_REPO;
		}
		self::$instances[ $tools->c['slug'] ] = $tools;
		$tools->hooks();
		return $tools;
	}

	private function option() {
		return $this->c['slug'] . '_notice';
	}

	private function hooks() {
		add_action( 'wp_body_open', array( $this, 'notice_bar' ), 1 );
		add_action( 'wp_head', array( $this, 'notice_style' ), 99 );
		add_filter( 'wp_robots', array( $this, 'robots' ), 999 );
		add_action( 'send_headers', array( $this, 'robots_header' ) );
		add_filter( 'auto_update_plugin', array( $this, 'auto_update' ), 10, 2 );
		if ( is_admin() ) {
			add_action( 'admin_menu', array( $this, 'menu' ), 20 );
		}
		$this->updater();
	}

	/* ---------------------------------------------------------------- staging */

	public static function is_staging() {
		$host = isset( $_SERVER['HTTP_HOST'] ) ? strtolower( (string) $_SERVER['HTTP_HOST'] ) : '';
		if ( '' === $host && function_exists( 'home_url' ) ) {
			$host = strtolower( (string) parse_url( home_url(), PHP_URL_HOST ) );
		}
		return (bool) preg_match( '/^(stage\d*|staging)\./', $host );
	}

	public function robots( $robots ) {
		if ( self::is_staging() ) {
			unset( $robots['index'], $robots['follow'], $robots['max-image-preview'], $robots['max-snippet'], $robots['max-video-preview'] );
			$robots['noindex']  = true;
			$robots['nofollow'] = true;
		}
		return $robots;
	}

	public function robots_header() {
		if ( self::is_staging() && ! headers_sent() ) {
			header( 'X-Robots-Tag: noindex, nofollow', true );
		}
	}

	public function auto_update( $update, $item ) {
		if ( self::is_staging() && isset( $item->plugin ) && plugin_basename( $this->c['file'] ) === $item->plugin ) {
			return true;
		}
		return $update;
	}

	/* ---------------------------------------------------------------- updates */

	private function token() {
		return defined( 'SITE_UPDATES_GITHUB_TOKEN' ) ? (string) SITE_UPDATES_GITHUB_TOKEN : '';
	}

	private function updater() {
		if ( '' === $this->token() ) {
			return;
		}
		require_once __DIR__ . '/vendor/plugin-update-checker/plugin-update-checker.php';
		$checker = \YahnisElsts\PluginUpdateChecker\v6\PucFactory::buildUpdateChecker(
			'https://github.com/' . $this->c['repo'] . '/',
			$this->c['file'],
			$this->c['slug']
		);
		$checker->setBranch( 'main' );
		$checker->setAuthentication( $this->token() );
		$api = $checker->getVcsApi();
		// One repository holds several sites: take only releases in this plugin's range,
		// and only the .zip named after this plugin.
		$api->setReleaseVersionFilter( $this->c['channel'], \YahnisElsts\PluginUpdateChecker\v6p0\Vcs\Api::RELEASE_FILTER_SKIP_PRERELEASE, 50 );
		$api->enableReleaseAssets( '/' . preg_quote( $this->c['slug'], '/' ) . '\.zip($|[?&#])/i', \YahnisElsts\PluginUpdateChecker\v6p0\Vcs\Api::REQUIRE_RELEASE_ASSETS );
		$this->checker = $checker;
	}

	/* ------------------------------------------------------------- notice bar */

	public function notice() {
		$n = get_option( $this->option(), array() );
		$n = is_array( $n ) ? $n : array();
		return $n + array( 'on' => 0, 'text' => '', 'link' => '', 'label' => '', 'until' => '' );
	}

	private function notice_live() {
		$n = $this->notice();
		if ( empty( $n['on'] ) || '' === trim( $n['text'] ) ) {
			return false;
		}
		if ( '' !== $n['until'] && strtotime( $n['until'] . ' 23:59:59' ) < time() ) {
			return false;
		}
		return $n;
	}

	public function notice_style() {
		if ( ! $this->notice_live() ) {
			return;
		}
		echo "<style id='site-notice-css'>.site-notice{background:#212c56;color:#fff;font:500 15px/1.45 'IBM Plex Sans',system-ui,sans-serif;padding:12px 20px;text-align:center;position:relative;z-index:1000}.site-notice a{color:#fff;text-decoration:underline;font-weight:600;margin-left:8px}</style>\n";
	}

	public function notice_bar() {
		$n = $this->notice_live();
		if ( ! $n ) {
			return;
		}
		echo '<div class="site-notice" role="status">' . esc_html( $n['text'] );
		if ( '' !== $n['link'] ) {
			echo '<a href="' . esc_url( $n['link'] ) . '">' . esc_html( '' !== $n['label'] ? $n['label'] : 'Lees meer' ) . '</a>';
		}
		echo "</div>\n";
	}

	/* ----------------------------------------------------------- admin screen */

	public function menu() {
		add_submenu_page( $this->c['menu'], 'Melding en updates', 'Melding en updates', 'manage_options', $this->c['slug'] . '-tools', array( $this, 'page' ) );
	}

	public function page() {
		if ( ! current_user_can( 'manage_options' ) ) {
			return;
		}
		$saved = false;
		if ( isset( $_POST['site_tools_nonce'] ) && wp_verify_nonce( sanitize_text_field( wp_unslash( $_POST['site_tools_nonce'] ) ), $this->option() ) ) {
			$in = wp_unslash( $_POST );
			update_option( $this->option(), array(
				'on'    => empty( $in['notice_on'] ) ? 0 : 1,
				'text'  => sanitize_text_field( isset( $in['notice_text'] ) ? $in['notice_text'] : '' ),
				'link'  => esc_url_raw( isset( $in['notice_link'] ) ? $in['notice_link'] : '' ),
				'label' => sanitize_text_field( isset( $in['notice_label'] ) ? $in['notice_label'] : '' ),
				'until' => preg_match( '/^\d{4}-\d{2}-\d{2}$/', isset( $in['notice_until'] ) ? $in['notice_until'] : '' ) ? $in['notice_until'] : '',
			), false );
			if ( function_exists( 'do_action' ) ) {
				do_action( 'litespeed_purge_all' );
			}
			$saved = true;
		}
		$n = $this->notice();
		?>
		<div class="wrap">
			<h1>Melding en updates · <?php echo esc_html( $this->c['name'] ); ?></h1>
			<?php if ( $saved ) : ?><div class="notice notice-success"><p>Opgeslagen. De cache is geleegd.</p></div><?php endif; ?>

			<h2>Melding boven elke pagina</h2>
			<p>Voor een dringend bericht als er geen nieuwe versie gemaakt kan worden. Verschijnt direct op alle pagina's van het nieuwe ontwerp.</p>
			<form method="post">
				<?php wp_nonce_field( $this->option(), 'site_tools_nonce' ); ?>
				<table class="form-table" role="presentation">
					<tr><th scope="row">Tonen</th><td><label><input type="checkbox" name="notice_on" value="1" <?php checked( ! empty( $n['on'] ) ); ?>> Melding aan</label></td></tr>
					<tr><th scope="row"><label for="notice_text">Tekst</label></th><td><input type="text" class="large-text" id="notice_text" name="notice_text" maxlength="200" value="<?php echo esc_attr( $n['text'] ); ?>" placeholder="Wij zijn van 24 december t/m 2 januari gesloten."></td></tr>
					<tr><th scope="row"><label for="notice_link">Link (optioneel)</label></th><td><input type="url" class="regular-text" id="notice_link" name="notice_link" value="<?php echo esc_attr( $n['link'] ); ?>" placeholder="https://"></td></tr>
					<tr><th scope="row"><label for="notice_label">Linktekst</label></th><td><input type="text" class="regular-text" id="notice_label" name="notice_label" maxlength="40" value="<?php echo esc_attr( $n['label'] ); ?>" placeholder="Lees meer"></td></tr>
					<tr><th scope="row"><label for="notice_until">Tonen tot en met</label></th><td><input type="date" id="notice_until" name="notice_until" value="<?php echo esc_attr( $n['until'] ); ?>"> <span class="description">Leeg = tot je hem uitzet.</span></td></tr>
				</table>
				<?php submit_button( 'Melding opslaan' ); ?>
			</form>

			<h2>Updates</h2>
			<table class="widefat striped" style="max-width:720px">
				<tr><td>Geïnstalleerde versie</td><td><code><?php echo esc_html( $this->c['version'] ); ?></code></td></tr>
				<tr><td>Updates uit GitHub</td><td><?php echo '' !== $this->token() ? 'Aan (' . esc_html( $this->c['repo'] ) . ')' : 'Uit: zet <code>SITE_UPDATES_GITHUB_TOKEN</code> in wp-config.php'; ?></td></tr>
				<tr><td>Deze omgeving</td><td><?php echo self::is_staging() ? 'Staging: updates worden automatisch geïnstalleerd, Google indexeert niets' : 'Live: installeer updates zelf onder Plugins'; ?></td></tr>
			</table>
			<p>Nieuwe versie? <strong>Plugins</strong> → <em>Controleer op updates</em> bij deze plugin → <strong>Nu bijwerken</strong>. Terug naar een vorige versie: zie <code>HOW-TO-CHANGE-THE-WEBSITE.md</code> in de repository.</p>
		</div>
		<?php
	}
}

endif;
