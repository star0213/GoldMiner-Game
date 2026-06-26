import com.GoldMiner.ui.*;

import javax.swing.*;

public class Start {
    public static void main(String[] args) throws Exception {
        // 设置UI风格为系统默认
        UIManager.setLookAndFeel(UIManager.getSystemLookAndFeelClassName());

        // 启动登录界面而非直接进入游戏
        SwingUtilities.invokeLater(() -> {
            try {
                new Login();
            } catch (Exception e) {
                e.printStackTrace();
            }
        });
    }
}