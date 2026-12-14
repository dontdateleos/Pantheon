import UIKit
import Capacitor

/// The game's screen: landscape only, no status bar, and the home bar fades out while you play
/// (a first swipe up only brings it back, so a swipe during a clash doesn't close the game).
class PantheonViewController: CAPBridgeViewController {
    override var prefersStatusBarHidden: Bool { true }
    override var prefersHomeIndicatorAutoHidden: Bool { true }
    override var preferredScreenEdgesDeferringSystemGestures: UIRectEdge { .bottom }
    override var supportedInterfaceOrientations: UIInterfaceOrientationMask { .landscape }

    override func viewDidLoad() {
        super.viewDidLoad()
        webView?.scrollView.isScrollEnabled = false
        webView?.scrollView.bounces = false
        webView?.isOpaque = false
        webView?.backgroundColor = UIColor(red: 15/255, green: 13/255, blue: 18/255, alpha: 1)
    }
}
