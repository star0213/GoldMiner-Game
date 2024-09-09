import com.GoldMiner.ui.*;

import javax.swing.*;

/**
 * 游戏入口函数
 * 该游戏由上玄开源，QQ1421148240
 */
public class Start {
    public static void main(String[] args) throws Exception {
        //ui为系统默认皮肤
        UIManager.setLookAndFeel(UIManager.getSystemLookAndFeelClassName());
        //登录类
        new Login();
        //new GameMain();
    }
}