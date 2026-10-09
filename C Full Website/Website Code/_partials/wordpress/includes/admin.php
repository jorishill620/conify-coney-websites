<?php
/**
 * Conify Site: setup screen (admin menu → Conify Site).
 *
 * 1. Pages: connects every page of the new design to a WordPress page. Existing
 *    pages are reused (same URL, same Yoast settings, old content kept underneath);
 *    missing ones are created. "Undo" puts every page back on its previous template.
 * 2. Forms: which Gravity Form goes into each form slot.
 * 3. Redirects: old pages that the new design merged into another page.
 * 4. Titles and descriptions: writes the new SEO texts into Yoast (old ones kept).
 * 5. Old addresses: pages, blog posts and archives that are not in the new design
 *    go to the most relevant new page (list: redirects.csv in the static site).
 */

defined( 'ABSPATH' ) || exit;

add_action( 'admin_menu', function () {
	add_menu_page( 'Conify Site', 'Conify Site', 'manage_options', 'conify-site', 'conify_site_admin_page', 'dashicons-layout', 59 );
} );

/** The WordPress page a page of the new design uses or will use; 0 = will be created. */
function conify_site_setup_target( $key, $spec ) {
	$connected = get_option( 'conify_site_pages', array() );
	if ( ! empty( $connected[ $key ] ) && get_post( $connected[ $key ] ) && 'trash' !== get_post_status( $connected[ $key ] ) ) {
		return (int) $connected[ $key ];
	}
	if ( 'index' === $key && 'page' === get_option( 'show_on_front' ) && get_option( 'page_on_front' ) ) {
		return (int) get_option( 'page_on_front' );
	}
	foreach ( array_filter( array_merge( array( $spec['slug'] ), $spec['reuse'] ) ) as $slug ) {
		$page = get_page_by_path( $slug, OBJECT, 'page' );
		if ( $page && 'trash' !== $page->post_status ) {
			return (int) $page->ID;
		}
	}
	return 0;
}

/** Existing WordPress pages that get the text page template: slug => ID. */
function conify_site_text_page_ids() {
	$ids = array();
	foreach ( conify_site( 'text_pages' ) as $slug ) {
		$page = get_page_by_path( $slug, OBJECT, 'page' );
		if ( $page && 'trash' !== $page->post_status ) {
			$ids[ $slug ] = (int) $page->ID;
		}
	}
	return $ids;
}

/** Connect all pages: reuse or create, remember the previous template, set ours. */
function conify_site_setup_apply() {
	$connected = array();
	foreach ( conify_site( 'pages' ) as $key => $spec ) {
		$id = conify_site_setup_target( $key, $spec );
		if ( ! $id ) {
			$id = wp_insert_post(
				array(
					'post_type'    => 'page',
					'post_status'  => 'publish',
					'post_title'   => $spec['title'],
					'post_name'    => $spec['slug'],
					'post_content' => '',
				),
				true
			);
			if ( is_wp_error( $id ) || ! $id ) {
				continue;
			}
			update_post_meta( $id, '_conify_created', 1 );
			if ( 'index' === $key ) {
				update_option( 'conify_site_prev_front', array( get_option( 'show_on_front' ), (int) get_option( 'page_on_front' ) ), false );
				update_option( 'show_on_front', 'page' );
				update_option( 'page_on_front', $id );
			}
		} elseif ( get_post_meta( $id, '_conify_created', true ) && 'publish' !== get_post_status( $id ) ) {
			wp_update_post( array( 'ID' => $id, 'post_status' => 'publish' ) );
		}
		if ( ! metadata_exists( 'post', $id, '_conify_prev_template' ) ) {
			update_post_meta( $id, '_conify_prev_template', (string) get_post_meta( $id, '_wp_page_template', true ) );
		}
		update_post_meta( $id, '_wp_page_template', $spec['template'] );
		$connected[ $key ] = (int) $id;
	}
	// Text pages (privacy, legal, thank-you pages): existing pages only, never created.
	foreach ( conify_site_text_page_ids() as $slug => $id ) {
		if ( ! metadata_exists( 'post', $id, '_conify_prev_template' ) ) {
			update_post_meta( $id, '_conify_prev_template', (string) get_post_meta( $id, '_wp_page_template', true ) );
		}
		update_post_meta( $id, '_wp_page_template', 'conify-site/tekstpagina.php' );
		$connected[ 'text:' . $slug ] = $id;
	}
	update_option( 'conify_site_pages', $connected, false );
}

/** Undo: previous templates back, pages we created back to draft, redirects off. */
function conify_site_setup_undo() {
	conify_site_seo_undo();
	foreach ( (array) get_option( 'conify_site_pages', array() ) as $id ) {
		if ( ! get_post( $id ) ) {
			continue;
		}
		if ( metadata_exists( 'post', $id, '_conify_prev_template' ) ) {
			$previous = (string) get_post_meta( $id, '_conify_prev_template', true );
			if ( '' !== $previous ) {
				update_post_meta( $id, '_wp_page_template', $previous );
			} else {
				delete_post_meta( $id, '_wp_page_template' );
			}
			delete_post_meta( $id, '_conify_prev_template' );
		}
		if ( get_post_meta( $id, '_conify_created', true ) ) {
			wp_update_post( array( 'ID' => $id, 'post_status' => 'draft' ) );
		}
	}
	$front = get_option( 'conify_site_prev_front' );
	if ( is_array( $front ) ) {
		update_option( 'show_on_front', $front[0] );
		update_option( 'page_on_front', $front[1] );
		delete_option( 'conify_site_prev_front' );
	}
	update_option( 'conify_site_redirects', 0 );
	update_option( 'conify_site_legacy', 0 );
	delete_option( 'conify_site_pages' );
}

/** Yoast fields per SEO text, and where the old value is kept for Undo. */
function conify_site_seo_fields() {
	return array(
		'title'       => array( '_yoast_wpseo_title', '_conify_prev_yoast_title' ),
		'description' => array( '_yoast_wpseo_metadesc', '_conify_prev_yoast_desc' ),
	);
}

/** Write the new design's titles and descriptions into Yoast. The old texts are kept; Undo restores them. */
function conify_site_seo_apply() {
	$seo   = conify_site( 'seo' );
	$texts = isset( $seo['nl'] ) ? $seo['nl'] : array();
	foreach ( (array) get_option( 'conify_site_pages', array() ) as $id ) {
		$template = get_page_template_slug( $id );
		if ( empty( $texts[ $template ] ) ) {
			continue;
		}
		foreach ( conify_site_seo_fields() as $field => $keys ) {
			if ( ! metadata_exists( 'post', $id, $keys[1] ) ) {
				update_post_meta( $id, $keys[1], (string) get_post_meta( $id, $keys[0], true ) );
			}
			update_post_meta( $id, $keys[0], $texts[ $template ][ $field ] );
		}
		wp_update_post( array( 'ID' => $id ) ); // lets Yoast refresh its cached copy of the page
	}
	// Yoast's own title for "page not found".
	$titles = get_option( 'wpseo_titles' );
	if ( is_array( $titles ) && ! empty( $texts['conify-site/404.php']['title'] ) ) {
		if ( false === get_option( 'conify_site_prev_404_title', false ) ) {
			update_option( 'conify_site_prev_404_title', isset( $titles['title-404-wpseo'] ) ? $titles['title-404-wpseo'] : '', false );
		}
		$titles['title-404-wpseo'] = $texts['conify-site/404.php']['title'];
		update_option( 'wpseo_titles', $titles );
	}
	update_option( 'conify_site_seo_applied', 1, false );
}

/** Put the old Yoast texts back. */
function conify_site_seo_undo() {
	foreach ( (array) get_option( 'conify_site_pages', array() ) as $id ) {
		$changed = false;
		foreach ( conify_site_seo_fields() as $keys ) {
			if ( metadata_exists( 'post', $id, $keys[1] ) ) {
				$previous = (string) get_post_meta( $id, $keys[1], true );
				if ( '' !== $previous ) {
					update_post_meta( $id, $keys[0], $previous );
				} else {
					delete_post_meta( $id, $keys[0] );
				}
				delete_post_meta( $id, $keys[1] );
				$changed = true;
			}
		}
		if ( $changed ) {
			wp_update_post( array( 'ID' => $id ) );
		}
	}
	$previous = get_option( 'conify_site_prev_404_title', false );
	$titles   = get_option( 'wpseo_titles' );
	if ( false !== $previous && is_array( $titles ) ) {
		$titles['title-404-wpseo'] = $previous;
		update_option( 'wpseo_titles', $titles );
	}
	delete_option( 'conify_site_prev_404_title' );
	delete_option( 'conify_site_seo_applied' );
}

/* One handler for all buttons. */
add_action( 'admin_post_conify_site', function () {
	if ( ! current_user_can( 'manage_options' ) ) {
		wp_die( 'You are not allowed to do this.' );
	}
	check_admin_referer( 'conify_site' );
	$do = isset( $_POST['conify_do'] ) ? sanitize_key( wp_unslash( $_POST['conify_do'] ) ) : '';
	if ( 'apply' === $do ) {
		conify_site_setup_apply();
	} elseif ( 'undo' === $do ) {
		conify_site_setup_undo();
	} elseif ( 'seo' === $do ) {
		conify_site_seo_apply();
	} elseif ( 'seo-undo' === $do ) {
		conify_site_seo_undo();
	} elseif ( 'legacy' === $do ) {
		update_option( 'conify_site_legacy', empty( $_POST['conify_legacy'] ) ? 0 : 1, false );
	} elseif ( 'save' === $do ) {
		$posted = isset( $_POST['conify_form'] ) && is_array( $_POST['conify_form'] ) ? wp_unslash( $_POST['conify_form'] ) : array();
		$forms  = array();
		foreach ( array_keys( conify_site( 'forms' ) ) as $slot ) {
			$forms[ $slot ] = isset( $posted[ $slot ] ) ? absint( $posted[ $slot ] ) : 0;
		}
		update_option( 'conify_site_forms', $forms, false );
		update_option( 'conify_site_redirects', empty( $_POST['conify_redirects'] ) ? 0 : 1, false );
	}
	do_action( 'litespeed_purge_all' ); // LiteSpeed Cache: show the change straight away.
	wp_safe_redirect( add_query_arg( array( 'page' => 'conify-site', 'conify_done' => $do ), admin_url( 'admin.php' ) ) );
	exit;
} );

/** Opening tag of a form that posts to the handler above. */
function conify_site_admin_form( $do ) {
	echo '<form method="post" action="' . esc_url( admin_url( 'admin-post.php' ) ) . '" style="display:inline-block;margin-right:8px">';
	echo '<input type="hidden" name="action" value="conify_site"><input type="hidden" name="conify_do" value="' . esc_attr( $do ) . '">';
	wp_nonce_field( 'conify_site' );
}

function conify_site_admin_page() {
	if ( ! current_user_can( 'manage_options' ) ) {
		return;
	}
	$templates = conify_site( 'templates' );
	$connected = get_option( 'conify_site_pages', array() );
	$done      = isset( $_GET['conify_done'] ) ? sanitize_key( wp_unslash( $_GET['conify_done'] ) ) : '';
	$messages  = array(
		'apply' => 'All pages are connected to the new design.',
		'undo'  => 'Undone: every page is back on its previous template.',
		'save'  => 'Settings saved.',
		'seo'      => 'The new titles and descriptions are in Yoast.',
		'seo-undo' => 'The old Yoast titles and descriptions are back.',
		'legacy'   => 'Old addresses saved.',
	);

	echo '<div class="wrap"><h1>Conify Site</h1>';
	echo '<p>Plugin version ' . esc_html( CONIFY_SITE_VERSION ) . '. The new design, generated from the static site.</p>';
	if ( isset( $messages[ $done ] ) ) {
		echo '<div class="notice notice-success is-dismissible"><p>' . esc_html( $messages[ $done ] ) . '</p></div>';
	}

	/* 1. Pages ------------------------------------------------------------ */
	echo '<h2>1. Pages</h2>';

	// A plugin update that adds a page does not connect it: the template is only
	// put on a page by "Connect". Say so loudly instead of leaving it to the table.
	$waiting = array();
	foreach ( conify_site( 'pages' ) as $key => $spec ) {
		$id = conify_site_setup_target( $key, $spec );
		if ( ! $id || get_page_template_slug( $id ) !== $spec['template'] ) {
			$waiting[] = $templates[ $spec['template'] ];
		}
	}
	if ( ! empty( $connected ) && $waiting ) {
		echo '<div class="notice notice-warning"><p><strong>' . count( $waiting ) . ' page(s) still show the old design:</strong> ';
		echo esc_html( implode( ', ', $waiting ) );
		echo '. Press <em>Connect again</em> below &mdash; an update that adds a page does not connect it by itself.</p></div>';
	}

	echo '<p>Existing pages keep their URL, Yoast settings and old content (hidden, restored by Undo). Missing pages are created.</p>';
	echo '<table class="widefat striped" style="max-width:1100px"><thead><tr><th>New design</th><th>WordPress page</th><th>Status</th><th>Template now</th></tr></thead><tbody>';
	foreach ( conify_site( 'pages' ) as $key => $spec ) {
		$id = conify_site_setup_target( $key, $spec );
		echo '<tr><td><strong>' . esc_html( $templates[ $spec['template'] ] ) . '</strong></td>';
		if ( $id ) {
			$current = get_page_template_slug( $id );
			$link    = get_permalink( $id );
			echo '<td><a href="' . esc_url( get_edit_post_link( $id, 'raw' ) ) . '">' . esc_html( get_the_title( $id ) ) . '</a>';
			echo ' &middot; <a href="' . esc_url( $link ) . '" target="_blank" rel="noopener">' . esc_html( wp_make_link_relative( $link ) ) . '</a></td>';
			echo '<td>' . esc_html( get_post_status( $id ) ) . '</td>';
			if ( $current === $spec['template'] ) {
				echo '<td><span class="dashicons dashicons-yes" style="color:#1a7f37"></span> new design</td>';
			} else {
				echo '<td>' . esc_html( $current ? $current : 'default (old design)' ) . '</td>';
			}
		} else {
			echo '<td><em>Will be created at /' . esc_html( $spec['slug'] ) . '/</em></td><td>&ndash;</td><td>&ndash;</td>';
		}
		echo '</tr>';
	}
	echo '</tbody></table>';

	$text_pages = conify_site_text_page_ids();
	if ( $text_pages ) {
		echo '<h3>Text pages</h3><p>These pages keep their own text (editable in WordPress) and show it in the new design with the template "Conify – Tekstpagina". You can also choose that template for any other page.</p>';
		echo '<table class="widefat striped" style="max-width:1100px"><thead><tr><th>WordPress page</th><th>Status</th><th>Template now</th></tr></thead><tbody>';
		foreach ( $text_pages as $id ) {
			$link    = get_permalink( $id );
			$current = get_page_template_slug( $id );
			echo '<tr><td><a href="' . esc_url( get_edit_post_link( $id, 'raw' ) ) . '">' . esc_html( get_the_title( $id ) ) . '</a>';
			echo ' &middot; <a href="' . esc_url( $link ) . '" target="_blank" rel="noopener">' . esc_html( wp_make_link_relative( $link ) ) . '</a></td>';
			echo '<td>' . esc_html( get_post_status( $id ) ) . '</td><td>';
			echo 'conify-site/tekstpagina.php' === $current ? '<span class="dashicons dashicons-yes" style="color:#1a7f37"></span> new design' : esc_html( $current ? $current : 'default (old design)' );
			echo '</td></tr>';
		}
		echo '</tbody></table>';
	}
	echo '<p>';
	conify_site_admin_form( 'apply' );
	submit_button( empty( $connected ) ? 'Connect all pages' : 'Connect again', 'primary', 'submit', false );
	echo '</form>';
	if ( ! empty( $connected ) ) {
		conify_site_admin_form( 'undo' );
		submit_button( 'Undo', 'secondary', 'submit', false );
		echo '</form>';
	}
	echo '</p>';

	/* 2 + 3. Forms and redirects ----------------------------------------- */
	conify_site_admin_form( 'save' );
	echo '<h2>2. Forms</h2>';
	$forms = get_option( 'conify_site_forms', array() );
	if ( class_exists( 'GFAPI' ) ) {
		$gravity = GFAPI::get_forms();
		echo '<table class="form-table" role="presentation">';
		foreach ( conify_site( 'forms' ) as $slot => $slot_info ) {
			$label = is_array( $slot_info ) ? $slot_info['label'] : $slot_info;
			$hint  = is_array( $slot_info ) && ! empty( $slot_info['hint'] ) ? $slot_info['hint'] : '';
			echo '<tr><th scope="row"><label for="conify-form-' . esc_attr( $slot ) . '">' . esc_html( $label ) . '</label></th><td>';
			echo '<select id="conify-form-' . esc_attr( $slot ) . '" name="conify_form[' . esc_attr( $slot ) . ']"><option value="0">&mdash; none (shows a mail link) &mdash;</option>';
			foreach ( $gravity as $form ) {
				$selected = ( isset( $forms[ $slot ] ) && (int) $forms[ $slot ] === (int) $form['id'] ) ? ' selected' : '';
				echo '<option value="' . esc_attr( $form['id'] ) . '"' . $selected . '>' . esc_html( $form['title'] ) . ' (#' . esc_html( $form['id'] ) . ')</option>';
			}
			echo '</select>';
			if ( '' !== $hint ) {
				echo '<p class="description">' . esc_html( $hint ) . '</p>';
			}
			echo '</td></tr>';
		}
		echo '</table>';
	} else {
		echo '<p>Gravity Forms is not active, so forms show a mail link.</p>';
	}

	echo '<h2>3. Redirects</h2>';
	echo '<p><label><input type="checkbox" name="conify_redirects" value="1"' . checked( (bool) get_option( 'conify_site_redirects' ), true, false ) . '> ';
	echo 'Send visitors of these old pages to their new place (permanent redirect):</label></p><ul style="list-style:disc;margin-left:2em">';
	foreach ( conify_site( 'redirects' ) as $old => $target ) {
		echo '<li>/' . esc_html( $old ) . '/ &rarr; ' . esc_html( $templates[ conify_site( 'pages' )[ $target[0] ]['template'] ] . $target[1] ) . '</li>';
	}
	echo '</ul>';
	submit_button( 'Save forms and redirects' );
	echo '</form>';

	/* 4. SEO texts -------------------------------------------------------- */
	echo '<h2>4. Titles and descriptions (Yoast)</h2>';
	if ( empty( $connected ) ) {
		echo '<p>Connect the pages first.</p></div>';
		return;
	}
	$seo   = conify_site( 'seo' );
	$texts = isset( $seo['nl'] ) ? $seo['nl'] : array();
	$old   = 0;
	foreach ( $connected as $id ) {
		$template = get_page_template_slug( $id );
		$own      = (string) get_post_meta( $id, '_yoast_wpseo_metadesc', true );
		if ( '' !== $own && isset( $texts[ $template ] ) && $own !== $texts[ $template ]['description'] ) {
			$old++;
		}
	}
	echo '<p>What Google shows. Pages without their own Yoast text already use the new one. ';
	echo esc_html( $old ) . ' of ' . esc_html( count( $connected ) ) . ' pages still have an older Yoast description of their own.</p>';
	echo '<p>';
	conify_site_admin_form( 'seo' );
	submit_button( 'Use the new titles and descriptions', 'secondary', 'submit', false );
	echo '</form>';
	if ( get_option( 'conify_site_seo_applied' ) ) {
		conify_site_admin_form( 'seo-undo' );
		submit_button( 'Restore the old ones', 'secondary', 'submit', false );
		echo '</form>';
	}
	echo '</p><p class="description">Writes them into each page\'s Yoast fields (and the Yoast 404 title), so they stay editable there. The old texts are kept and come back with "Restore" or Undo.</p>';

	/* 5. Old addresses ----------------------------------------------------- */
	$legacy = conify_site( 'legacy' );
	echo '<h2>5. Old pages, blog and news</h2>';
	echo '<p>' . esc_html( count( $legacy ) ) . ' old addresses (old pages, blog posts, archives) go to the most relevant page of the new design with a permanent redirect, and are left out of the sitemap for Google. The pages themselves stay in WordPress, untouched.</p>';
	conify_site_admin_form( 'legacy' );
	echo '<p><label><input type="checkbox" name="conify_legacy" value="1"' . checked( (bool) get_option( 'conify_site_legacy' ), true, false ) . '> Redirect the old addresses</label></p>';
	submit_button( 'Save', 'secondary', 'submit', false );
	echo '</form>';
	echo '<details style="margin-top:12px;max-width:1100px"><summary style="cursor:pointer">Show all ' . esc_html( count( $legacy ) ) . '</summary>';
	echo '<table class="widefat striped" style="margin-top:8px"><thead><tr><th>Old address</th><th>Goes to</th></tr></thead><tbody>';
	$templates = conify_site( 'templates' );
	$pages     = conify_site( 'pages' );
	foreach ( $legacy as $old => $target ) {
		$name = 'index' === $target[0] ? 'Conify – Homepage' : $templates[ $pages[ $target[0] ]['template'] ];
		echo '<tr><td><code>' . esc_html( $old ) . '</code></td><td>' . esc_html( $name . $target[1] ) . '</td></tr>';
	}
	echo '</tbody></table></details>';
	echo '</div>';
}
